import { type Centavos, lerReais } from "./dinheiro";
import type { ModoAjuda } from "./evento";
import { normalizarChavePix, type TipoChavePix } from "./pix";
import { normalizarTexto } from "./texto";

export interface EventoNovo {
  nome: string;
  quando: string;
  onde: string;
  valorPorPessoa: Centavos | null;
  modo: ModoAjuda;
  tipoChave: TipoChavePix;
  chavePix: string;
  /** Sem o organizador. */
  convidados: string[];
  /** `quem` é null, "" (o organizador) ou um nome de `convidados`. */
  itens: { nome: string; quem: string | null }[];
}

const MODOS: readonly string[] = ["ambos", "pix", "compra"] satisfies ModoAjuda[];
const CHAVES: readonly string[] = ["celular", "email", "cpf", "aleatoria"] satisfies TipoChavePix[];

/** Lê o formulário de evento. O organizador também pode aparecer pelo nome. */
export function lerFormulario(
  campos: (nome: string) => string,
  organizador: string,
): { evento: EventoNovo } | { erro: string } {
  const modo = campos("modo");
  const tipoChave = campos("tipoChave");
  if (!MODOS.includes(modo) || !CHAVES.includes(tipoChave)) return { erro: "Confira os campos." };

  const nome = campos("nome").trim().slice(0, 60);
  if (!nome) return { erro: "Dê um nome ao evento." };

  const ajuda = campos("valor").trim();
  const valorPorPessoa = ajuda ? lerReais(ajuda) : null;
  if (valorPorPessoa === 0) return { erro: "Não entendi o valor por pessoa. Exemplo: 50." };

  const chave = campos("chavePix").trim();
  const chavePix = chave ? normalizarChavePix(tipoChave as TipoChavePix, chave) : "";
  if (chavePix === null) return { erro: "Essa chave Pix não combina com o tipo escolhido." };

  const convidados: string[] = [];
  const pessoa = (bruto: string): string | null => {
    const n = bruto.trim().slice(0, 30).trim();
    const chaveNome = normalizarTexto(n);
    if (!chaveNome) return null;
    if (["eu", "comigo", normalizarTexto(organizador)].includes(chaveNome)) return "";
    const existente = convidados.find((c) => normalizarTexto(c) === chaveNome);
    if (existente) return existente;
    convidados.push(n);
    return n;
  };
  campos("convidados").split(/[,\n]/).forEach(pessoa);
  const itens = campos("itens")
    .split("\n")
    .flatMap((linha) => {
      const [item = "", ...quem] = linha.split(":");
      const nomeItem = item.trim().slice(0, 60);
      return nomeItem ? [{ nome: nomeItem, quem: pessoa(quem.join(":")) }] : [];
    });
  if (convidados.length > 99) return { erro: "O limite é de 100 pessoas por evento." };
  if (itens.length > 200) return { erro: "O limite é de 200 itens por evento." };

  return {
    evento: {
      nome,
      quando: campos("quando").trim().slice(0, 60),
      onde: campos("onde").trim().slice(0, 100),
      valorPorPessoa,
      modo: modo as ModoAjuda,
      tipoChave: tipoChave as TipoChavePix,
      chavePix,
      convidados,
      itens,
    },
  };
}
