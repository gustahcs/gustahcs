import type { Centavos } from "./dinheiro";

export type TipoLancamento = "compra" | "pix" | "devolucao";

export interface Convidado {
  id: string;
  /** Não paga, como crianças. */
  isento?: boolean;
}

export interface Lancamento {
  tipo: TipoLancamento;
  convidadoId: string;
  valor: Centavos;
}

export interface ContaConvidado {
  convidadoId: string;
  compra: Centavos;
  pix: Centavos;
  devolucao: Centavos;
  /** Quanto cabe à pessoa. */
  cota: Centavos;
  /** Negativo: falta pagar. Positivo: tem a receber. Zero: em dia. */
  saldo: Centavos;
}

export interface Contas {
  /** Na mesma ordem dos convidados recebidos. */
  convidados: ContaConvidado[];
  totalCompras: Centavos;
  /** Soma das cotas. */
  combinado: Centavos;
  /** Pix recebidos menos devoluções. */
  caixa: Centavos;
  emDia: number;
}

/**
 * Divide um total em partes iguais sem perder centavos.
 * Os centavos que sobram vão, um a um, para as primeiras partes.
 */
export function dividirCentavos(total: Centavos, partes: number): Centavos[] {
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new RangeError("O total deve ser um inteiro de centavos, zero ou maior.");
  }
  if (!Number.isSafeInteger(partes) || partes < 0) {
    throw new RangeError("O número de partes deve ser um inteiro, zero ou maior.");
  }
  if (partes === 0) return [];
  const base = Math.floor(total / partes);
  const sobra = total % partes;
  return Array.from({ length: partes }, (_, i) => base + (i < sobra ? 1 : 0));
}

const somar = (valores: Centavos[]) => valores.reduce((a, b) => a + b, 0);

/**
 * Calcula a conta de cada convidado.
 *
 * Com `valorPorPessoa`, cada pagante deve esse valor. Sem ele (null ou 0), o
 * total das compras é dividido igualmente entre os pagantes. A ordem dos
 * convidados decide quem fica com os centavos que sobram, então deve ser estável.
 */
export function calcularContas(
  valorPorPessoa: Centavos | null,
  convidados: readonly Convidado[],
  lancamentos: readonly Lancamento[],
): Contas {
  const porId = new Map<string, ContaConvidado>(
    convidados.map(({ id }) => [
      id,
      { convidadoId: id, compra: 0, pix: 0, devolucao: 0, cota: 0, saldo: 0 },
    ]),
  );
  for (const { tipo, convidadoId, valor } of lancamentos) {
    const conta = porId.get(convidadoId);
    if (conta) conta[tipo] += valor;
  }

  const contas = [...porId.values()];
  const totalCompras = somar(contas.map((c) => c.compra));
  const pagantes = convidados.filter((c) => !c.isento);
  const partes = valorPorPessoa ? null : dividirCentavos(totalCompras, pagantes.length);
  pagantes.forEach(({ id }, i) => {
    const conta = porId.get(id);
    if (conta) conta.cota = partes?.[i] ?? valorPorPessoa ?? 0;
  });
  for (const c of contas) c.saldo = c.compra + c.pix - c.devolucao - c.cota;

  return {
    convidados: contas,
    totalCompras,
    combinado: somar(contas.map((c) => c.cota)),
    caixa: somar(contas.map((c) => c.pix - c.devolucao)),
    emDia: contas.filter((c) => c.saldo === 0).length,
  };
}
