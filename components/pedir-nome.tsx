"use client";

import { useActionState } from "react";
import { salvarNome } from "@/app/acoes";

export function PedirNome() {
  const [estado, enviar, enviando] = useActionState(salvarNome, null);
  return (
    <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-[18vh] pb-15">
      <h1 className="text-center text-[34px] leading-tight font-bold tracking-tight">Como te chamam?</h1>
      <form action={enviar} className="grid gap-5">
        <div className="grupo">
          <label className="linha">
            <span>Seu nome</span>
            <input name="nome" required maxLength={30} autoComplete="given-name" className="min-h-8 min-w-0 flex-1 bg-transparent text-right" />
          </label>
        </div>
        <p role="alert" className="text-center text-erro empty:hidden">
          {estado?.erro}
        </p>
        <button className="botao botao-principal min-h-[50px]" disabled={enviando}>
          Continuar
        </button>
      </form>
    </main>
  );
}
