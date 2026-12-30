import type { Acao, DadosEvento } from "@/lib/evento";

export interface PropsAba {
  dados: DadosEvento;
  fazer: (acao: Acao) => void;
  avisar: (texto: string) => void;
}
