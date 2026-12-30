import { calcularContas, type Contas, type TipoLancamento } from "./contas";
import { type Centavos, formatarReais } from "./dinheiro";
import { lerMensagemSimples } from "./mensagem";
import type { TipoChavePix } from "./pix";
import { normalizarTexto } from "./texto";

export type ModoAjuda = "ambos" | "pix" | "compra";

export interface Evento {
  id: string;
  /** Código do link. */
  codigo: string;
  nome: string;
  quando: string;
  onde: string;
  /** null: o total das compras é dividido no final. */
  valorPorPessoa: Centavos | null;
  modo: ModoAjuda;
  tipoChave: TipoChavePix;
  chavePix: string;
}

export interface Pessoa {
  id: string;
  nome: string;
  isento: boolean;
  organiza: boolean;
}

export interface Item {
  id: string;
  nome: string;
  convidadoId: string | null;
  feito: boolean;
}

export interface Gasto {
  id: string;
  tipo: TipoLancamento;
  convidadoId: string;
  descricao: string;
  valor: Centavos;
}

export interface Mensagem {
  id: string;
  /** Quem escreveu ou, na resposta do assistente, a quem ele respondeu. */
  convidadoId: string | null;
  doAssistente: boolean;
  texto: string;
  registro: { gastoId: string | null; rotulo: string; valor: Centavos } | null;
  desfeita: boolean;
}

export interface DadosEvento {
  evento: Evento;
  euId: string;
  convidados: Pessoa[];
  itens: Item[];
  gastos: Gasto[];
  mensagens: Mensagem[];
}

/** Tudo o que se pode fazer dentro de um evento. */
export type Acao =
  | { tipo: "mensagem"; texto: string; confirmada: boolean }
  | { tipo: "desfazer"; mensagemId: string }
  | { tipo: "acertar"; convidadoId: string }
  | { tipo: "apagarGasto"; gastoId: string }
  | { tipo: "adicionarItem"; nome: string }
  | { tipo: "apagarItem"; itemId: string }
  | { tipo: "marcarItem"; itemId: string; feito: boolean }
  | { tipo: "atribuirItem"; itemId: string; convidadoId: string | null }
  | { tipo: "adicionarConvidado"; nome: string }
  | { tipo: "isentar"; convidadoId: string; isento: boolean }
  | { tipo: "tirarConvidado"; convidadoId: string };

export const PERGUNTA_VALOR =
  "Me diga o que foi e quanto deu. Por exemplo: comprei a carne, deu 120.";

export const euSou = (d: DadosEvento) => d.convidados.find((c) => c.id === d.euId);
export const souOrganizador = (d: DadosEvento) => euSou(d)?.organiza ?? false;
export const nomeDe = (d: DadosEvento, id: string | null) =>
  d.convidados.find((c) => c.id === id)?.nome ?? "Alguém";

export const contasDe = (d: DadosEvento): Contas =>
  calcularContas(
    d.evento.valorPorPessoa,
    d.convidados,
    d.gastos,
  );

export const saldoDe = (d: DadosEvento, convidadoId: string): Centavos =>
  contasDe(d).convidados.find((c) => c.convidadoId === convidadoId)?.saldo ?? 0;

/** Item pendente da lista que combina com o que foi comprado. */
export function acharItem(itens: readonly Item[], nome: string): Item | undefined {
  const procurado = normalizarTexto(nome);
  if (!procurado) return undefined;
  return itens.find((i) => {
    const n = normalizarTexto(i.nome);
    return !i.feito && (n.includes(procurado) || procurado.includes(n));
  });
}

/** O autor do registro e o organizador podem apagar. */
export const podeApagarGasto = (d: DadosEvento, g: Gasto) =>
  souOrganizador(d) || g.convidadoId === d.euId;

/**
 * Aplica uma ação aos dados, sem servidor. Serve ao evento de exemplo e à resposta
 * imediata da tela; no app real, quem decide é o banco. `id` identifica o que for criado.
 */
export function aplicarAcao(d: DadosEvento, acao: Acao, id: string): DadosEvento {
  const adm = souOrganizador(d);
  switch (acao.tipo) {
    case "mensagem": {
      const lido = lerMensagemSimples(acao.texto);
      const minha: Mensagem = {
        id,
        convidadoId: d.euId,
        doAssistente: false,
        texto: acao.texto,
        registro: null,
        desfeita: false,
      };
      const resposta: Mensagem = { ...minha, id: `${id}-r`, doAssistente: true };
      if (!lido || (lido.duvidoso && !acao.confirmada)) {
        return {
          ...d,
          mensagens: [...d.mensagens, minha, { ...resposta, texto: PERGUNTA_VALOR }],
        };
      }
      const descricao = lido.tipo === "pix" ? "Pix" : lido.item;
      const item = lido.tipo === "compra" ? acharItem(d.itens, lido.item) : undefined;
      const gastoId = `${id}-g`;
      return {
        ...d,
        gastos: [
          ...d.gastos,
          { id: gastoId, tipo: lido.tipo, convidadoId: d.euId, descricao, valor: lido.valor },
        ],
        itens: d.itens.map((i) =>
          i === item ? { ...i, feito: true, convidadoId: i.convidadoId ?? d.euId } : i,
        ),
        mensagens: [
          ...d.mensagens,
          minha,
          {
            ...resposta,
            texto: lido.tipo === "pix" ? "Anotei seu Pix." : "Anotei.",
            registro: {
              gastoId,
              rotulo: `${descricao} (${nomeDe(d, d.euId)})`,
              valor: lido.valor,
            },
          },
        ],
      };
    }
    case "desfazer": {
      const gastoId = d.mensagens.find((m) => m.id === acao.mensagemId)?.registro?.gastoId;
      return gastoId ? aplicarAcao(d, { tipo: "apagarGasto", gastoId }, id) : d;
    }
    case "apagarGasto": {
      const gasto = d.gastos.find((g) => g.id === acao.gastoId);
      if (!gasto || !podeApagarGasto(d, gasto)) return d;
      const item = d.itens.find(
        (i) => i.feito && gasto.tipo === "compra" && normalizarTexto(i.nome) === normalizarTexto(gasto.descricao),
      );
      return {
        ...d,
        gastos: d.gastos.filter((g) => g !== gasto),
        itens: d.itens.map((i) => (i === item ? { ...i, feito: false } : i)),
        mensagens: d.mensagens.map((m) =>
          m.registro?.gastoId === gasto.id
            ? { ...m, desfeita: true, registro: { ...m.registro, gastoId: null } }
            : m,
        ),
      };
    }
    case "acertar": {
      const saldo = saldoDe(d, acao.convidadoId);
      if (saldo === 0 || (saldo > 0 ? !adm : acao.convidadoId !== d.euId)) return d;
      const gasto: Gasto = {
        id,
        tipo: saldo < 0 ? "pix" : "devolucao",
        convidadoId: acao.convidadoId,
        descricao: saldo < 0 ? "Pix" : "Devolução",
        valor: Math.abs(saldo),
      };
      return { ...d, gastos: [...d.gastos, gasto] };
    }
    case "adicionarItem":
      return adm
        ? { ...d, itens: [...d.itens, { id, nome: acao.nome, convidadoId: null, feito: false }] }
        : d;
    case "apagarItem":
      return adm ? { ...d, itens: d.itens.filter((i) => i.id !== acao.itemId) } : d;
    case "marcarItem":
      return {
        ...d,
        itens: d.itens.map((i) => (i.id === acao.itemId ? { ...i, feito: acao.feito } : i)),
      };
    case "atribuirItem":
      return {
        ...d,
        itens: d.itens.map((i) =>
          i.id === acao.itemId ? { ...i, convidadoId: acao.convidadoId } : i,
        ),
      };
    case "adicionarConvidado":
      return adm && !nomeRepetido(d, acao.nome)
        ? {
            ...d,
            convidados: [
              ...d.convidados,
              { id, nome: acao.nome, isento: false, organiza: false },
            ],
          }
        : d;
    case "isentar":
      return adm
        ? {
            ...d,
            convidados: d.convidados.map((c) =>
              c.id === acao.convidadoId ? { ...c, isento: acao.isento } : c,
            ),
          }
        : d;
    case "tirarConvidado": {
      const pessoa = d.convidados.find((c) => c.id === acao.convidadoId);
      if (!adm || !pessoa || pessoa.organiza || temGastos(d, pessoa.id)) return d;
      return {
        ...d,
        convidados: d.convidados.filter((c) => c !== pessoa),
        itens: d.itens.map((i) =>
          i.convidadoId === pessoa.id ? { ...i, convidadoId: null } : i,
        ),
      };
    }
  }
}

export const temGastos = (d: DadosEvento, convidadoId: string) =>
  d.gastos.some((g) => g.convidadoId === convidadoId);

export const nomeRepetido = (d: DadosEvento, nome: string) =>
  d.convidados.some((c) => normalizarTexto(c.nome) === normalizarTexto(nome));

/** Motivo para recusar a ação antes de tentar, ou null. */
export function motivoParaRecusar(d: DadosEvento, acao: Acao): string | null {
  if (acao.tipo === "tirarConvidado" && temGastos(d, acao.convidadoId)) {
    return "Essa pessoa tem gastos anotados. Apague os gastos antes.";
  }
  if (acao.tipo === "adicionarConvidado" && nomeRepetido(d, acao.nome)) {
    return "Já tem alguém com esse nome.";
  }
  return null;
}

/** Confere o formato de uma ação vinda do navegador. */
export function lerAcao(entrada: unknown): Acao | null {
  if (typeof entrada !== "object" || entrada === null) return null;
  const a = entrada as Record<string, unknown>;
  const id = (v: unknown): v is string =>
    typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
  const texto = (v: unknown, max: number) => {
    const t = typeof v === "string" ? v.trim() : "";
    return t.length > 0 && t.length <= max ? t : null;
  };
  switch (a.tipo) {
    case "mensagem": {
      const t = texto(a.texto, 1000);
      return t ? { tipo: a.tipo, texto: t, confirmada: a.confirmada === true } : null;
    }
    case "desfazer":
      return id(a.mensagemId) ? { tipo: a.tipo, mensagemId: a.mensagemId } : null;
    case "acertar":
    case "tirarConvidado":
      return id(a.convidadoId) ? { tipo: a.tipo, convidadoId: a.convidadoId } : null;
    case "apagarGasto":
      return id(a.gastoId) ? { tipo: a.tipo, gastoId: a.gastoId } : null;
    case "adicionarItem": {
      const nome = texto(a.nome, 60);
      return nome ? { tipo: a.tipo, nome } : null;
    }
    case "adicionarConvidado": {
      const nome = texto(a.nome, 30);
      return nome ? { tipo: a.tipo, nome } : null;
    }
    case "apagarItem":
      return id(a.itemId) ? { tipo: a.tipo, itemId: a.itemId } : null;
    case "marcarItem":
      return id(a.itemId) && typeof a.feito === "boolean"
        ? { tipo: a.tipo, itemId: a.itemId, feito: a.feito }
        : null;
    case "atribuirItem":
      return id(a.itemId) && (a.convidadoId === null || id(a.convidadoId))
        ? { tipo: a.tipo, itemId: a.itemId, convidadoId: a.convidadoId }
        : null;
    case "isentar":
      return id(a.convidadoId) && typeof a.isento === "boolean"
        ? { tipo: a.tipo, convidadoId: a.convidadoId, isento: a.isento }
        : null;
    default:
      return null;
  }
}

/** Texto do convite para colar no grupo. Não leva a chave Pix, que só participantes veem. */
export function textoConvite(d: DadosEvento, link: string): string {
  const { evento: e } = d;
  const como = { pix: " no Pix", compra: ", comprando algo", ambos: ", no Pix ou comprando algo" };
  const pendentes = d.itens.filter((i) => !i.feito);
  return [
    e.nome,
    [e.quando, e.onde].filter(Boolean).join(", "),
    "",
    e.valorPorPessoa
      ? `Cada um ajuda com ${formatarReais(e.valorPorPessoa)}${como[e.modo]}.`
      : "A gente divide o total no final.",
    pendentes.length
      ? `\nO que levar:\n${pendentes
          .map((i) => `${i.nome}: ${i.convidadoId ? nomeDe(d, i.convidadoId) : "quem pega?"}`)
          .join("\n")}`
      : "",
    link && `\nEntre aqui: ${link}`,
  ]
    .filter((linha, i) => linha || i === 2)
    .join("\n");
}

/** Resumo final com um prêmio para cada pessoa, sem o assistente. */
export function textoResumo(d: DadosEvento): string {
  const contas = contasDe(d);
  const maior = Math.max(0, ...contas.convidados.map((c) => c.compra));
  const patrocinador = contas.convidados.find((c) => maior > 0 && c.compra === maior);
  const linhas = contas.convidados.map((c) => {
    const premio =
      c === patrocinador
        ? "patrocínio máster"
        : c.saldo < 0
          ? `prêmio fiado, falta ${formatarReais(-c.saldo)}`
          : c.compra
            ? "mão na massa"
            : c.pix
              ? "Pix em dia"
              : "presença ilustre";
    return `${nomeDe(d, c.convidadoId)}: ${premio}`;
  });
  return [`${d.evento.nome}: ${formatarReais(contas.totalCompras)} em compras.`, ...linhas].join(
    "\n",
  );
}
