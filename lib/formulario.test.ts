import { expect, it } from "vitest";
import { formatarCelular, lerCelular } from "./celular";
import { lerFormulario } from "./formulario";

const base = { nome: "Churrasco", modo: "ambos", tipoChave: "celular" };
const ler = (campos: Record<string, string>) =>
  lerFormulario((n) => ({ ...base, ...campos })[n as "nome"] ?? "", "Rafa");

it("lê itens e pessoas sem repetir nomes", () => {
  expect(ler({ valor: "50", convidados: "Léo, Ana, rafa", itens: "Carvão: leo\nCarne: Bia\nGelo\nSal: eu" })).toMatchObject({
    evento: {
      valorPorPessoa: 5000,
      convidados: ["Léo", "Ana", "Bia"],
      itens: [
        { nome: "Carvão", quem: "Léo" },
        { nome: "Carne", quem: "Bia" },
        { nome: "Gelo", quem: null },
        { nome: "Sal", quem: "" },
      ],
    },
  });
});

it("deixa o valor vazio para dividir no final", () => {
  expect(ler({})).toMatchObject({ evento: { valorPorPessoa: null, chavePix: "" } });
});

it("recusa campos inválidos", () => {
  expect(ler({ nome: " " })).toHaveProperty("erro");
  expect(ler({ valor: "abc" })).toHaveProperty("erro");
  expect(ler({ chavePix: "123" })).toHaveProperty("erro");
  expect(ler({ modo: "hack" })).toHaveProperty("erro");
});

it("lê e formata celular", () => {
  expect(formatarCelular("65999999999")).toBe("(65) 99999-9999");
  expect(lerCelular("(65) 99999-9999")).toBe("+5565999999999");
  expect(lerCelular("+55 65 99999-9999")).toBe("+5565999999999");
  expect(lerCelular("6533334444")).toBeNull();
  expect(lerCelular("99999-9999")).toBeNull();
});
