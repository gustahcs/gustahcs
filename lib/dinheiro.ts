/** Valor em centavos, sempre inteiro. R$ 12,50 é 1250. */
export type Centavos = number;

const LIMITE_REAIS = 1_000_000;

/**
 * Lê um valor em reais e devolve centavos.
 * Aceita número (em reais) ou texto: "120", "R$ 1.234,56", "12.50".
 * Devolve 0 quando não há um valor único e positivo abaixo de R$ 1 milhão.
 */
export function lerReais(entrada: unknown): Centavos {
  if (typeof entrada === "number") {
    return Number.isFinite(entrada) && entrada > 0 && entrada < LIMITE_REAIS
      ? Math.round(entrada * 100)
      : 0;
  }
  const numeros = String(entrada ?? "").match(/\d[\d.,]*/g);
  // "100 a 150" é ambíguo: melhor não ler do que anotar um valor errado.
  if (numeros?.length !== 1) return 0;

  // A pontuação final é da frase: "deu R$ 1.200."
  let texto = numeros[0].replace(/[.,]+$/, "");
  if (texto.includes(",")) texto = texto.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(texto)) texto = texto.replace(/\./g, "");
  return lerReais(Number(texto));
}

/** Formata centavos: 12000 vira "R$ 120" e 1250 vira "R$ 12,50". */
export function formatarReais(valor: Centavos): string {
  return (valor / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: valor % 100 ? 2 : 0,
  });
}
