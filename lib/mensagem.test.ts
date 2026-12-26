import { expect, it } from "vitest";
import { lerMensagemSimples } from "./mensagem";
import { normalizarTexto } from "./texto";

it.each([
  ["Comprei a carne, deu 120", "carne", 12000],
  ["comprei 2 kg de linguiça por R$ 45,90", "2 kg linguiça", 4590],
  ["carvão 1.200,00", "carvão", 120000],
  ["gelo 15 reais", "gelo", 1500],
  ["deu 30.", "Compra", 3000],
])("lê a compra em %j", (texto, item, valor) => {
  expect(lerMensagemSimples(texto)).toEqual({ tipo: "compra", item, valor });
});

it.each(["fiz o pix de 50", "Mandei 50", "transferi R$ 50,00"])("lê o Pix em %j", (texto) => {
  expect(lerMensagemSimples(texto)).toEqual({ tipo: "pix", valor: 5000 });
});

it.each(["", "comprei a carne", "vou levar 2 kg", "chego às 15h"])(
  "não inventa valor em %j",
  (texto) => expect(lerMensagemSimples(texto)).toBeNull(),
);

it("compara nomes sem acento nem maiúsculas", () => {
  expect(normalizarTexto(" Léo ")).toBe("leo");
});
