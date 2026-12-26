import { describe, expect, it } from "vitest";
import { formatarReais, lerReais } from "./dinheiro";

describe("lerReais", () => {
  it.each<[unknown, number]>([
    ["120", 12000],
    ["R$ 50", 5000],
    ["12,5", 1250],
    ["12,50", 1250],
    ["12.50", 1250],
    ["1.200", 120000],
    ["1.234,56", 123456],
    ["R$ 12.345.678,00", 0],
    ["999999,99", 99999999],
    ["50 reais", 5000],
    ["0,01", 1],
    [120.5, 12050],
    [19.99, 1999],
    [0.1 + 0.2, 30],
  ])("lê %j como %i centavos", (entrada, centavos) => {
    expect(lerReais(entrada)).toBe(centavos);
  });

  it("ignora a pontuação da frase", () => {
    expect(lerReais("R$ 1.200.")).toBe(120000);
    expect(lerReais("50,")).toBe(5000);
  });

  it("não junta números diferentes", () => {
    expect(lerReais("100 a 150")).toBe(0);
    expect(lerReais("2 x 50")).toBe(0);
  });

  it.each([null, undefined, "", "R$", "nada", 0, -5, NaN, Infinity, 1e6, "1.2.3", {}])(
    "devolve 0 para %j",
    (entrada) => expect(lerReais(entrada)).toBe(0),
  );
});

describe("formatarReais", () => {
  // O Intl usa espaço não separável depois do R$.
  const f = (v: number) => formatarReais(v).replace(/\s/g, " ");
  it("mostra centavos só quando existem", () => {
    expect(f(12000)).toBe("R$ 120");
    expect(f(1250)).toBe("R$ 12,50");
    expect(f(123456)).toBe("R$ 1.234,56");
    expect(f(1)).toBe("R$ 0,01");
    expect(f(0)).toBe("R$ 0");
  });
});
