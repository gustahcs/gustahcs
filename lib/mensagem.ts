import { type Centavos, lerReais } from "./dinheiro";

export type LeituraMensagem =
  | { tipo: "compra"; item: string; valor: Centavos }
  | { tipo: "pix"; valor: Centavos };

const VALOR_NO_FIM =
  /(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?!\s*(?:kg|g|l|litros?|latas?|sacos?|garrafas?|pacotes?|caixas?|h)\b)\s*(?:reais|conto|pila)?(?=[^\d]*$)/i;

const PALAVRAS_IGNORADAS = new Set(
  "eu comprei peguei levei trouxe deu foi custou paguei por de r$ o a os as um uma".split(" "),
);

/**
 * Entende o básico sem o assistente: "comprei a carne, deu 120" ou "fiz o pix de 50".
 * Usa o último número da mensagem e ignora quantidades com unidade ("2 kg").
 * Devolve null quando não há valor; nesse caso, pergunte quanto deu.
 */
export function lerMensagemSimples(texto: string): LeituraMensagem | null {
  const achado = VALOR_NO_FIM.exec(texto);
  const valor = lerReais(achado?.[1]);
  if (!achado || !valor) return null;
  if (/\bpix\b|transfer|mandei/i.test(texto)) return { tipo: "pix", valor };

  const item = texto
    .slice(0, achado.index)
    .replace(/[,.:]/g, " ")
    .split(/\s+/)
    .filter((p) => p && !PALAVRAS_IGNORADAS.has(p.toLowerCase()))
    .join(" ");
  return { tipo: "compra", item: item || "Compra", valor };
}
