import { describe, expect, it } from "vitest";
import { calcularContas, dividirCentavos, type Lancamento } from "./contas";

const gente = (...ids: string[]) => ids.map((id) => ({ id }));
const lanca = (
  tipo: Lancamento["tipo"],
  convidadoId: string,
  valor: number,
): Lancamento => ({ tipo, convidadoId, valor });
const saldos = (c: ReturnType<typeof calcularContas>) =>
  Object.fromEntries(c.convidados.map((x) => [x.convidadoId, x.saldo]));

describe("dividirCentavos", () => {
  it("dá os centavos que sobram às primeiras partes", () => {
    expect(dividirCentavos(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(dividirCentavos(2, 3)).toEqual([1, 1, 0]);
    expect(dividirCentavos(0, 2)).toEqual([0, 0]);
    expect(dividirCentavos(100, 0)).toEqual([]);
  });

  it("sempre fecha a soma, com no máximo 1 centavo de diferença", () => {
    for (let total = 0; total <= 300; total++) {
      for (let n = 1; n <= 13; n++) {
        const partes = dividirCentavos(total, n);
        expect(partes.reduce((a, b) => a + b, 0)).toBe(total);
        expect(Math.max(...partes) - Math.min(...partes)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("recusa valores que não são centavos inteiros", () => {
    expect(() => dividirCentavos(10.5, 2)).toThrow(RangeError);
    expect(() => dividirCentavos(-1, 2)).toThrow(RangeError);
    expect(() => dividirCentavos(100, 1.5)).toThrow(RangeError);
  });
});

describe("calcularContas com valor por pessoa", () => {
  it("reproduz o churrasco de exemplo do protótipo", () => {
    const c = calcularContas(5000, gente("rafa", "ana", "leo", "bia"), [
      lanca("compra", "ana", 12000),
      lanca("pix", "bia", 5000),
    ]);
    expect(saldos(c)).toEqual({ rafa: -5000, ana: 7000, leo: -5000, bia: 0 });
    expect(c).toMatchObject({ totalCompras: 12000, combinado: 20000, caixa: 5000, emDia: 1 });
  });

  it("aceita compra e Pix somados e desconta a devolução", () => {
    const c = calcularContas(5000, gente("ana", "bia"), [
      lanca("compra", "ana", 3000),
      lanca("pix", "ana", 2000),
      lanca("compra", "bia", 8000),
      lanca("devolucao", "bia", 3000),
    ]);
    expect(saldos(c)).toEqual({ ana: 0, bia: 0 });
    expect(c).toMatchObject({ caixa: -1000, emDia: 2 });
  });

  it("não cobra isento, mas devolve o que ele comprou", () => {
    const c = calcularContas(5000, [{ id: "ana" }, { id: "nina", isento: true }], [
      lanca("compra", "nina", 1000),
    ]);
    expect(saldos(c)).toEqual({ ana: -5000, nina: 1000 });
  });
});

describe("calcularContas sem valor por pessoa", () => {
  it.each([null, 0])("divide o total das compras (valor %j)", (valor) => {
    const c = calcularContas(valor, gente("ana", "bia", "leo"), [lanca("compra", "bia", 10000)]);
    expect(c.convidados.map((x) => x.cota)).toEqual([3334, 3333, 3333]);
    expect(saldos(c)).toEqual({ ana: -3334, bia: 6667, leo: -3333 });
    expect(c.combinado).toBe(c.totalCompras);
  });

  it("divide só entre quem paga", () => {
    const c = calcularContas(
      null,
      [{ id: "nina", isento: true }, { id: "ana" }, { id: "bia" }],
      [lanca("compra", "ana", 101)],
    );
    expect(c.convidados.map((x) => x.cota)).toEqual([0, 51, 50]);
  });

  it("zera todos os saldos depois dos acertos", () => {
    const c = calcularContas(null, gente("ana", "bia"), [
      lanca("compra", "ana", 10000),
      lanca("pix", "bia", 5000),
      lanca("devolucao", "ana", 5000),
    ]);
    expect(c).toMatchObject({ caixa: 0, emDia: 2 });
  });

  it("aguenta lista vazia, só isentos e lançamento de quem saiu", () => {
    expect(calcularContas(null, [], [lanca("compra", "x", 100)])).toMatchObject({
      totalCompras: 0,
      emDia: 0,
    });
    const c = calcularContas(null, [{ id: "nina", isento: true }], [lanca("compra", "nina", 100)]);
    expect(c.combinado).toBe(0);
  });
});
