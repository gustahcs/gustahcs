import { describe, expect, it } from "vitest";
import { cpfValido, crc16, gerarCodigoPix, normalizarChavePix } from "./pix";

/** Lê os campos id + tamanho + valor, como faz o app do banco. */
function lerCampos(codigo: string): Record<string, string> {
  const campos: Record<string, string> = {};
  for (let i = 0; i < codigo.length; ) {
    const tamanho = Number(codigo.slice(i + 2, i + 4));
    campos[codigo.slice(i, i + 2)] = codigo.slice(i + 4, i + 4 + tamanho);
    i += 4 + tamanho;
  }
  return campos;
}

describe("crc16", () => {
  it("bate com o valor de referência do CRC-16/CCITT-FALSE", () => {
    expect(crc16("123456789")).toBe("29B1");
  });

  it("bate com o exemplo do manual do Banco Central", () => {
    expect(
      crc16(
        "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000" +
          "5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304",
      ),
    ).toBe("1D3D");
  });
});

describe("gerarCodigoPix", () => {
  it("monta todos os campos e fecha com o CRC", () => {
    const codigo = gerarCodigoPix({ chave: "+5565999999999", nome: "João", valor: 5000 });
    const campos = lerCampos(codigo);
    expect(campos).toMatchObject({
      "00": "01",
      "52": "0000",
      "53": "986",
      "54": "50.00",
      "58": "BR",
      "59": "JOAO",
      "60": "BRASIL",
      "62": "0503***",
    });
    expect(lerCampos(campos["26"] ?? "")).toEqual({
      "00": "br.gov.bcb.pix",
      "01": "+5565999999999",
    });
    expect(campos["63"]).toBe(crc16(codigo.slice(0, -4)));
  });

  const nome = (n: string) =>
    lerCampos(gerarCodigoPix({ chave: "a@b.co", nome: n, valor: 1 }))["59"];
  it("limita o nome a 25 letras sem acento", () => {
    expect(nome("Maria Aparecida da Conceição Souza")).toBe("MARIA APARECIDA DA CONCEI");
    expect(nome("Maria Aparecida Conceicao Souza")).toBe("MARIA APARECIDA CONCEICAO");
    expect(nome("🔥")).toBe("AMIGO");
  });

  it.each([
    [1, "0.01"],
    [1999, "19.99"],
    [123456, "1234.56"],
  ])("escreve %i centavos como %s", (valor, texto) => {
    expect(lerCampos(gerarCodigoPix({ chave: "a@b.co", nome: "Ana", valor }))["54"]).toBe(texto);
  });

  it("recusa valor ou chave inválidos", () => {
    for (const valor of [0, -100, 10.5, NaN]) {
      expect(() => gerarCodigoPix({ chave: "a@b.co", nome: "Ana", valor })).toThrow(RangeError);
    }
    expect(() => gerarCodigoPix({ chave: "", nome: "Ana", valor: 1 })).toThrow(RangeError);
  });
});

describe("chaves Pix", () => {
  it("valida CPF pelos dígitos verificadores", () => {
    expect(cpfValido("52998224725")).toBe(true);
    expect(cpfValido("52998224724")).toBe(false);
    expect(cpfValido("11111111111")).toBe(false);
  });

  it.each([
    ["celular", "(65) 99999-9999", "+5565999999999"],
    ["celular", "+55 65 99999-9999", "+5565999999999"],
    ["celular", "(55) 99999-9999", "+5555999999999"],
    ["celular", "99999-9999", null],
    ["cpf", "529.982.247-25", "52998224725"],
    ["cpf", "529.982.247-24", null],
    ["email", " Ana@Exemplo.com ", "ana@exemplo.com"],
    ["email", "joão@exemplo.com", null],
    ["email", "ana", null],
    ["aleatoria", "123E4567-E12B-12D1-A456-426655440000", "123e4567-e12b-12d1-a456-426655440000"],
    ["aleatoria", "123e4567", null],
  ] as const)("%s %j vira %j", (tipo, entrada, saida) => {
    expect(normalizarChavePix(tipo, entrada)).toBe(saida);
  });
});
