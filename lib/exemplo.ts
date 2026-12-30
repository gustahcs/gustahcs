import type { DadosEvento } from "./evento";

const mensagem = { registro: null, desfeita: false };

/** O churrasco de exemplo do protótipo. */
export const EXEMPLO: DadosEvento = {
  evento: {
    id: "exemplo",
    codigo: "",
    nome: "Churrasco de exemplo",
    quando: "sábado, 15h",
    onde: "casa do Rafa",
    valorPorPessoa: 5000,
    modo: "ambos",
    tipoChave: "celular",
    chavePix: "",
  },
  euId: "rafa",
  convidados: [
    { id: "rafa", nome: "Rafa", isento: false, organiza: true },
    { id: "ana", nome: "Ana", isento: false, organiza: false },
    { id: "leo", nome: "Léo", isento: false, organiza: false },
    { id: "bia", nome: "Bia", isento: false, organiza: false },
  ],
  itens: [
    { id: "carne", nome: "Carne", convidadoId: "ana", feito: true },
    { id: "carvao", nome: "Carvão", convidadoId: "leo", feito: false },
    { id: "gelo", nome: "Gelo", convidadoId: null, feito: false },
  ],
  gastos: [
    { id: "g1", tipo: "compra", convidadoId: "ana", descricao: "Carne", valor: 12000 },
    { id: "g2", tipo: "pix", convidadoId: "bia", descricao: "Pix", valor: 5000 },
  ],
  mensagens: [
    { ...mensagem, id: "m1", convidadoId: "ana", doAssistente: false, texto: "Peguei a carne, deu 120" },
    {
      ...mensagem,
      id: "m2",
      convidadoId: "ana",
      doAssistente: true,
      texto: "Anotei.",
      registro: { gastoId: "g1", rotulo: "Carne (Ana)", valor: 12000 },
    },
    { ...mensagem, id: "m3", convidadoId: "bia", doAssistente: false, texto: "fiz o pix de 50" },
    {
      ...mensagem,
      id: "m4",
      convidadoId: "bia",
      doAssistente: true,
      texto: "Anotei seu Pix.",
      registro: { gastoId: "g2", rotulo: "Pix (Bia)", valor: 5000 },
    },
  ],
};
