"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoFormulario } from "@/components/formulario-evento";
import { acharItem, lerAcao, saldoDe } from "@/lib/evento";
import { lerFormulario } from "@/lib/formulario";
import { lerMensagemSimples } from "@/lib/mensagem";
import { buscarEvento, meuNome, textoDoErro } from "@/servidor/eventos";
import { banco } from "@/servidor/supabase";

// Toda função daqui pode ser chamada por qualquer pessoa na internet, com qualquer argumento.
// Os tipos não valem em execução: confira o formato. A permissão é conferida pelo banco.

type Resultado = { erro: string } | null;
const INVALIDO = { erro: "Pedido inválido." };
const ehTexto = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;
const ehId = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
const ehCodigo = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{32}$/.test(v);

export async function abrirSessao(acesso: string, renovacao: string): Promise<Resultado> {
  if (!ehTexto(acesso, 5000) || !ehTexto(renovacao, 500)) return INVALIDO;
  const { error } = await (await banco()).auth.setSession({
    access_token: acesso,
    refresh_token: renovacao,
  });
  return error ? { erro: "Não consegui entrar. Peça outro código." } : null;
}

export async function sair() {
  await (await banco()).auth.signOut({ scope: "local" });
  redirect("/");
}

export async function salvarNome(_: Resultado, dados: FormData): Promise<Resultado> {
  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome || nome.length > 30) return { erro: "Diga seu nome, com até 30 letras." };
  const { error } = await (await banco()).rpc("salvar_nome", { p_nome: nome });
  if (error) return { erro: textoDoErro(error) };
  refresh();
  return null;
}

export async function entrarNoEvento(
  codigo: string,
  convidadoId: string | null,
  nome: string | null,
): Promise<Resultado> {
  if (!ehCodigo(codigo) || !(convidadoId === null || ehId(convidadoId)) || !(nome === null || ehTexto(nome, 30))) {
    return INVALIDO;
  }
  const { error } = await (await banco()).rpc("entrar_no_evento", {
    p_codigo: codigo,
    p_convidado: convidadoId as string,
    p_nome: nome as string,
  });
  refresh();
  return error ? { erro: textoDoErro(error) } : null;
}

const camposDe = (dados: FormData) =>
  Object.fromEntries(
    [...dados].flatMap(([k, v]) => (typeof v === "string" && !k.startsWith("$") ? [[k, v.slice(0, 15000)]] : [])),
  );

export async function criarEvento(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const campos = camposDe(dados);
  const lido = lerFormulario((n) => campos[n] ?? "", (await meuNome()) ?? "");
  if ("erro" in lido) return { erro: lido.erro, campos };
  const e = lido.evento;
  const { data: codigo, error } = await (await banco()).rpc("criar_evento", {
    p_nome: e.nome,
    p_quando: e.quando,
    p_onde: e.onde,
    p_valor: e.valorPorPessoa as number,
    p_modo: e.modo,
    p_tipo_chave: e.tipoChave,
    p_chave_pix: e.chavePix,
    p_convidados: e.convidados,
    p_itens: e.itens,
  });
  if (error) return { erro: textoDoErro(error), campos };
  redirect(`/e/${codigo}`);
}

export async function editarEvento(
  id: string,
  codigo: string,
  _: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const campos = camposDe(dados);
  if (!ehId(id) || !ehCodigo(codigo)) return { ...INVALIDO, campos };
  const lido = lerFormulario((n) => campos[n] ?? "", "");
  if ("erro" in lido) return { erro: lido.erro, campos };
  const e = lido.evento;
  const { error } = await (await banco()).rpc("editar_evento", {
    p_evento: id,
    p_nome: e.nome,
    p_quando: e.quando,
    p_onde: e.onde,
    p_valor: e.valorPorPessoa as number,
    p_modo: e.modo,
    p_tipo_chave: e.tipoChave,
    p_chave_pix: e.chavePix,
  });
  if (error) return { erro: textoDoErro(error), campos };
  redirect(`/e/${codigo}`);
}

export async function trocarLink(id: string): Promise<Resultado> {
  if (!ehId(id)) return INVALIDO;
  const { data, error } = await (await banco()).rpc("trocar_link", { p_evento: id });
  if (error) return { erro: textoDoErro(error) };
  redirect(`/e/${data}`);
}

export async function apagarEvento(id: string): Promise<Resultado> {
  if (!ehId(id)) return INVALIDO;
  const { error } = await (await banco()).rpc("apagar_evento", { p_evento: id });
  if (error) return { erro: textoDoErro(error) };
  redirect("/");
}

/** Executa uma ação dentro do evento. Valores são sempre recalculados aqui, nunca recebidos. */
export async function executar(eventoId: string, entrada: unknown): Promise<Resultado> {
  const acao = lerAcao(entrada);
  if (!acao || !ehId(eventoId)) return INVALIDO;
  const db = await banco();
  const p_evento = eventoId;

  const pedido = async () => {
    switch (acao.tipo) {
      case "mensagem": {
        const lido = lerMensagemSimples(acao.texto);
        const vale = lido && (!lido.duvidoso || acao.confirmada) ? lido : null;
        const compra = vale?.tipo === "compra" ? vale.item : null;
        const item = compra ? acharItem((await buscarEvento(eventoId))?.itens ?? [], compra) : undefined;
        return db.rpc("anotar", {
          p_evento,
          p_texto: acao.texto,
          p_tipo: (vale?.tipo ?? null) as string,
          p_descricao: compra as string,
          p_valor: (vale?.valor ?? null) as number,
          p_item: (item?.id ?? null) as string,
        });
      }
      case "acertar": {
        const dados = await buscarEvento(eventoId);
        const saldo = dados ? saldoDe(dados, acao.convidadoId) : 0;
        if (saldo === 0) return { error: null };
        return db.rpc("acertar", {
          p_evento,
          p_convidado: acao.convidadoId,
          p_tipo: saldo < 0 ? "pix" : "devolucao",
          p_valor: Math.abs(saldo),
        });
      }
      case "desfazer": {
        const { data } = await db.from("mensagens").select("lancamento_id").eq("id", acao.mensagemId).maybeSingle();
        return data?.lancamento_id
          ? db.rpc("apagar_lancamento", { p_evento, p_lancamento: data.lancamento_id })
          : { error: null };
      }
      case "apagarGasto":
        return db.rpc("apagar_lancamento", { p_evento, p_lancamento: acao.gastoId });
      case "adicionarItem":
        return db.rpc("adicionar_item", { p_evento, p_nome: acao.nome });
      case "apagarItem":
        return db.rpc("apagar_item", { p_evento, p_item: acao.itemId });
      case "marcarItem":
        return db.rpc("marcar_item", { p_evento, p_item: acao.itemId, p_feito: acao.feito });
      case "atribuirItem":
        return db.rpc("atribuir_item", { p_evento, p_item: acao.itemId, p_convidado: acao.convidadoId as string });
      case "adicionarConvidado":
        return db.rpc("adicionar_convidado", { p_evento, p_nome: acao.nome });
      case "isentar":
        return db.rpc("isentar_convidado", { p_evento, p_convidado: acao.convidadoId, p_isento: acao.isento });
      case "tirarConvidado":
        return db.rpc("tirar_convidado", { p_evento, p_convidado: acao.convidadoId });
    }
  };
  const { error } = await pedido();
  refresh();
  return error ? { erro: textoDoErro(error) } : null;
}
