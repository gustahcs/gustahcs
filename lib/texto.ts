/** Tira acentos, maiúsculas e espaços das pontas, para comparar nomes e itens. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
