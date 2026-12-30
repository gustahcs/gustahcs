import "server-only";
import type { DadosEvento, ModoAjuda } from "@/lib/evento";
import type { TipoLancamento } from "@/lib/contas";
import type { TipoChavePix } from "@/lib/pix";
import { banco } from "./supabase";

const CODIGO = /^[0-9a-f]{32}$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Lê um evento pelo código do link ou pelo id. Devolve null a quem não participa. */
export async function buscarEvento(chave: string): Promise<DadosEvento | null> {
  const coluna = CODIGO.test(chave) ? "codigo" : UUID.test(chave) ? "id" : null;
  if (!coluna) return null;
  const db = await banco();
  const ordem = { ascending: true };
  const [evento, convites] = await Promise.all([
    db
      .from("eventos")
      .select(
        `id, codigo, nome, quando, onde, valor_por_pessoa, modo, tipo_chave, chave_pix,
         convidados (id, nome, isento, organiza),
         itens (id, nome, convidado_id, feito),
         lancamentos (id, tipo, convidado_id, descricao, valor),
         mensagens (id, convidado_id, do_assistente, texto, lancamento_id, rotulo, valor, desfeita)`,
      )
      .eq(coluna, chave)
      .order("criado_em", { ...ordem, referencedTable: "convidados" })
      .order("id", { ...ordem, referencedTable: "convidados" })
      .order("criado_em", { ...ordem, referencedTable: "itens" })
      .order("id", { ...ordem, referencedTable: "itens" })
      .order("criado_em", { ...ordem, referencedTable: "lancamentos" })
      .order("id", { ...ordem, referencedTable: "lancamentos" })
      .order("criado_em", { ascending: false, referencedTable: "mensagens" })
      .limit(200, { referencedTable: "mensagens" })
      .maybeSingle(),
    db.rpc("meus_convites"),
  ]);
  if (evento.error || convites.error) throw new Error("Falha ao ler o evento.");
  const e = evento.data;
  const eu = convites.data.find((c) => c.evento_id === e?.id);
  if (!e || !eu) return null;

  return {
    evento: {
      id: e.id,
      codigo: e.codigo,
      nome: e.nome,
      quando: e.quando,
      onde: e.onde,
      valorPorPessoa: e.valor_por_pessoa,
      modo: e.modo as ModoAjuda,
      tipoChave: e.tipo_chave as TipoChavePix,
      chavePix: e.chave_pix,
    },
    euId: eu.convidado_id,
    convidados: e.convidados,
    itens: e.itens.map((i) => ({ id: i.id, nome: i.nome, convidadoId: i.convidado_id, feito: i.feito })),
    gastos: e.lancamentos.map((l) => ({
      id: l.id,
      tipo: l.tipo as TipoLancamento,
      convidadoId: l.convidado_id,
      descricao: l.descricao,
      valor: l.valor,
    })),
    mensagens: e.mensagens.toReversed().map((m) => ({
      id: m.id,
      convidadoId: m.convidado_id,
      doAssistente: m.do_assistente,
      texto: m.texto,
      registro:
        m.rotulo !== null && m.valor !== null
          ? { gastoId: m.lancamento_id, rotulo: m.rotulo, valor: m.valor }
          : null,
      desfeita: m.desfeita,
    })),
  };
}

export async function listarEventos() {
  const { data, error } = await (await banco())
    .from("eventos")
    .select("codigo, nome, quando, onde")
    .order("criado_em", { ascending: false })
    .limit(100);
  if (error) throw new Error("Falha ao listar os eventos.");
  return data;
}

export async function meuNome(): Promise<string | null> {
  const { data, error } = await (await banco()).from("perfis").select("nome").maybeSingle();
  if (error) throw new Error("Falha ao ler o perfil.");
  return data?.nome ?? null;
}

export interface Convite {
  nome: string;
  livres: { id: string; nome: string }[];
}

export async function verConvite(codigo: string): Promise<Convite | { erro: string } | null> {
  if (!CODIGO.test(codigo)) return null;
  const { data, error } = await (await banco()).rpc("ver_convite", { p_codigo: codigo });
  if (error) return { erro: textoDoErro(error) };
  return data as unknown as Convite | null;
}

/** Só as mensagens escritas por nós (RA001) chegam à tela; o resto pode revelar detalhes do banco. */
export const textoDoErro = (erro: { code?: string; message: string }) =>
  erro.code === "RA001" ? erro.message : "Não consegui salvar. Tente de novo.";
