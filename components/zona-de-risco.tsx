"use client";

import { useState, useTransition } from "react";
import { apagarEvento, trocarLink } from "@/app/acoes";

export function ZonaDeRisco({ eventoId }: { eventoId: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState("");
  const [ocupado, comecar] = useTransition();
  const fazer = (acao: typeof apagarEvento) =>
    comecar(async () => {
      const r = await acao(eventoId);
      setErro(r?.erro ?? "");
    });
  return (
    <section className="grid gap-2.5">
      <button type="button" className="botao bg-celula" disabled={ocupado} onClick={() => fazer(trocarLink)}>
        Trocar o link do convite
      </button>
      <p className="px-4 text-[13px] text-suave">O link antigo para de funcionar. Quem já entrou continua no evento.</p>
      <button
        type="button"
        className="botao bg-celula text-erro"
        disabled={ocupado}
        onClick={() => (confirmando ? fazer(apagarEvento) : setConfirmando(true))}
      >
        {confirmando ? "Apagar de vez?" : "Apagar evento"}
      </button>
      <p role="alert" className="text-erro empty:hidden">
        {erro}
      </p>
    </section>
  );
}
