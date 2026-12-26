import type { Centavos } from "./dinheiro";

export type TipoChavePix = "celular" | "email" | "cpf" | "aleatoria";

/** CRC-16/CCITT-FALSE, exigido no fim do código Pix. Espera texto ASCII. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function cpfValido(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1+$/.test(cpf)) return false;
  const digito = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(cpf[i]) * (n + 1 - i);
    return ((soma * 10) % 11) % 10;
  };
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

/** Valida a chave e devolve no formato do Pix, ou null se não combina com o tipo. */
export function normalizarChavePix(tipo: TipoChavePix, entrada: string): string | null {
  const texto = entrada.trim();
  const digitos = texto.replace(/\D/g, "");
  switch (tipo) {
    case "celular": {
      const numero = digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
      return /^\d{10,11}$/.test(numero) ? `+55${numero}` : null;
    }
    case "cpf":
      return cpfValido(digitos) ? digitos : null;
    case "email":
      // Só ASCII visível: o CRC e os tamanhos do código contam bytes.
      return /^[!-~]+@[!-~]+\.[!-~]+$/.test(texto) && texto.length <= 77
        ? texto.toLowerCase()
        : null;
    case "aleatoria":
      return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(texto)
        ? texto.toLowerCase()
        : null;
  }
}

const campo = (id: string, valor: string) =>
  id + String(valor.length).padStart(2, "0") + valor;

export interface DadosPix {
  /** Já normalizada por `normalizarChavePix`. */
  chave: string;
  nome: string;
  valor: Centavos;
}

/** Monta o código Pix copia e cola. */
export function gerarCodigoPix({ chave, nome, valor }: DadosPix): string {
  if (!/^[!-~]{1,77}$/.test(chave)) throw new RangeError("Chave Pix inválida.");
  if (!Number.isSafeInteger(valor) || valor <= 0) {
    throw new RangeError("O valor do Pix deve ser um inteiro de centavos maior que zero.");
  }
  const recebedor =
    nome
      .normalize("NFD")
      .replace(/[^A-Za-z0-9 ]/g, "")
      .trim()
      .slice(0, 25)
      .trimEnd()
      .toUpperCase() || "AMIGO";

  const codigo =
    campo("00", "01") +
    campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave)) +
    campo("52", "0000") + // categoria não informada
    campo("53", "986") + // real
    campo("54", (valor / 100).toFixed(2)) +
    campo("58", "BR") +
    campo("59", recebedor) +
    campo("60", "BRASIL") +
    campo("62", campo("05", "***")) + // sem identificador da transação
    "6304"; // id e tamanho do CRC, que também entram no cálculo
  return codigo + crc16(codigo);
}
