import { describe, expect, it } from "vitest";
import {
  type Acao,
  aplicarAcao,
  contasDe,
  lerAcao,
  motivoParaRecusar,
  saldoDe,
  textoConvite,
  textoResumo,
} from "./evento";
import { EXEMPLO } from "./exemplo";

const ID = "123e4567-e89b-42d3-a456-426655440000";
const faz = (acao: Acao, d = EXEMPLO) => aplicarAcao(d, acao, "novo");
const diz = (texto: string, confirmada = false) => faz({ tipo: "mensagem", texto, confirmada });
const comoAna = { ...EXEMPLO, euId: "ana" };

describe("aplicarAcao", () => {
  it("anota a compra e marca o item da lista", () => {
    const d = diz("comprei o gelo, deu 20");
    expect(d.gastos.at(-1)).toMatchObject({ tipo: "compra", convidadoId: "rafa", valor: 2000 });
    expect(d.itens.find((i) => i.id === "gelo")).toMatchObject({ feito: true, convidadoId: "rafa" });
    expect(d.mensagens.at(-1)?.registro).toMatchObject({ rotulo: "gelo (Rafa)", valor: 2000 });
  });

  it("não anota sem valor nem quantidade não confirmada", () => {
    expect(diz("comprei a carne").gastos).toEqual(EXEMPLO.gastos);
    expect(diz("comprei 3 cervejas").gastos).toEqual(EXEMPLO.gastos);
    expect(diz("comprei 3 cervejas", true).gastos.at(-1)?.valor).toBe(300);
  });

  it("desfaz o registro e reabre o item", () => {
    const d = diz("comprei o gelo, deu 20");
    const e = faz({ tipo: "desfazer", mensagemId: "novo-r" }, d);
    expect(e.gastos).toEqual(EXEMPLO.gastos);
    expect(e.itens.find((i) => i.id === "gelo")?.feito).toBe(false);
    expect(e.mensagens.at(-1)?.desfeita).toBe(true);
  });

  it("acerta o saldo: Pix da própria pessoa, devolução só do organizador", () => {
    const rafa = faz({ tipo: "acertar", convidadoId: "rafa" });
    expect(saldoDe(rafa, "rafa")).toBe(0);
    const ana = faz({ tipo: "acertar", convidadoId: "ana" });
    expect(ana.gastos.at(-1)).toMatchObject({ tipo: "devolucao", valor: 7000 });
    expect(contasDe(ana).caixa).toBe(-2000);
    expect(faz({ tipo: "acertar", convidadoId: "leo" })).toBe(EXEMPLO);
    expect(faz({ tipo: "acertar", convidadoId: "ana" }, comoAna)).toBe(comoAna);
  });

  it("reserva a administração ao organizador", () => {
    for (const acao of [
      { tipo: "adicionarItem", nome: "Sal" },
      { tipo: "apagarItem", itemId: "gelo" },
      { tipo: "adicionarConvidado", nome: "Edu" },
      { tipo: "isentar", convidadoId: "bia", isento: true },
      { tipo: "tirarConvidado", convidadoId: "leo" },
      { tipo: "apagarGasto", gastoId: "g2" },
    ] satisfies Acao[]) {
      expect(faz(acao, comoAna)).toBe(comoAna);
      expect(faz(acao)).not.toBe(EXEMPLO);
    }
  });

  it("não tira quem tem gastos nem repete nome", () => {
    const tirar: Acao = { tipo: "tirarConvidado", convidadoId: "ana" };
    expect(motivoParaRecusar(EXEMPLO, tirar)).toMatch(/gastos/);
    expect(faz(tirar)).toBe(EXEMPLO);
    expect(motivoParaRecusar(EXEMPLO, { tipo: "adicionarConvidado", nome: "leo" })).toMatch(/nome/);
  });
});

describe("lerAcao", () => {
  it("aceita ações bem formadas e ignora campos extras", () => {
    expect(lerAcao({ tipo: "mensagem", texto: " oi ", valor: 9 })).toEqual({
      tipo: "mensagem",
      texto: "oi",
      confirmada: false,
    });
    expect(lerAcao({ tipo: "atribuirItem", itemId: ID, convidadoId: null })).not.toBeNull();
  });

  it.each([
    null,
    "x",
    {},
    { tipo: "outra" },
    { tipo: "mensagem", texto: "" },
    { tipo: "mensagem", texto: "a".repeat(1001) },
    { tipo: "desfazer", mensagemId: "1 or 1=1" },
    { tipo: "isentar", convidadoId: ID, isento: "sim" },
    { tipo: "atribuirItem", itemId: ID },
  ])("recusa %j", (entrada) => expect(lerAcao(entrada)).toBeNull());
});

it("o convite leva o link, mas nunca a chave Pix", () => {
  const d = { ...EXEMPLO, evento: { ...EXEMPLO.evento, chavePix: "+5523900000001" } };
  const texto = textoConvite(d, "https://racha.exemplo/e/abc");
  expect(texto).toContain("Gelo: quem pega?");
  expect(texto).toContain("https://racha.exemplo/e/abc");
  expect(texto).not.toContain("5523900000001");
});

it("o resumo dá um prêmio a cada pessoa", () => {
  const linhas = textoResumo(EXEMPLO).split("\n");
  expect(linhas).toHaveLength(5);
  expect(linhas).toContain("Ana: patrocínio máster");
  expect(linhas).toContain("Bia: Pix em dia");
});
