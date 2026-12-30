/** Formata enquanto a pessoa digita: (65) 99999-9999. */
export function formatarCelular(entrada: string): string {
  const d = digitosDoCelular(entrada);
  if (d.length > 6) return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
  return d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
}

/** Devolve no formato internacional, ou null se não for celular brasileiro com DDD. */
export function lerCelular(entrada: string): string | null {
  const d = digitosDoCelular(entrada);
  return /^[1-9]{2}9\d{8}$/.test(d) ? `+55${d}` : null;
}

function digitosDoCelular(entrada: string): string {
  const d = entrada.replace(/\D/g, "");
  return (d.length > 11 && d.startsWith("55") ? d.slice(2) : d).slice(0, 11);
}
