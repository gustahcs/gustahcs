"use client";

import { useState } from "react";
import { TelaEvento } from "@/components/evento/tela-evento";
import { aplicarAcao } from "@/lib/evento";
import { EXEMPLO } from "@/lib/exemplo";

/** Funciona só no navegador: nada é salvo. */
export function EventoExemplo() {
  const [dados, setDados] = useState(EXEMPLO);
  return (
    <TelaEvento
      dados={dados}
      fazer={(acao) => {
        const id = crypto.randomUUID();
        setDados((d) => aplicarAcao(d, acao, id));
      }}
    />
  );
}
