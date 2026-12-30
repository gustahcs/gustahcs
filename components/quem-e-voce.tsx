"use client";

import { type FormEvent, useState, useTransition } from "react";
import { entrarNoEvento } from "@/app/acoes";

interface Props {
  codigo: string;
  evento: string;
  livres: { id: string; nome: string }[];
  meuNome: string | null;
}

export function QuemEVoce({ codigo, evento, livres, meuNome }: Props) {
  const [novo, setNovo] = useState(livres.length === 0);
  const [nome, setNome] = useState(meuNome ?? "");
  const [erro, setErro] = useState("");
  const [entrando, comecar] = useTransition();

  const entrar = (convidadoId: string | null, comNome: string | null) =>
    comecar(async () => {
      const r = await entrarNoEvento(codigo, convidadoId, comNome);
      setErro(r?.erro ?? "");
    });

  return (
    <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-[12vh] pb-15">
      <div className="grid gap-1">
        <p className="pl-1 text-[15px] text-suave">{evento}</p>
        <h1 className="pl-1 text-[34px] leading-tight font-bold tracking-tight">
          {novo ? "Como te chamam?" : "Quem é você na lista?"}
        </h1>
      </div>
      {novo ? (
        <form
          className="grid gap-5"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (nome.trim()) entrar(null, nome.trim());
          }}
        >
          <input
            aria-label="Seu nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            maxLength={30}
            autoComplete="given-name"
            className="grupo min-h-[52px] w-full px-4"
          />
          <button className="botao botao-principal min-h-[50px]" disabled={entrando}>
            Entrar no evento
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {livres.map((c) => (
            <button key={c.id} type="button" className="botao" disabled={entrando} onClick={() => entrar(c.id, null)}>
              {c.nome}
            </button>
          ))}
          <button type="button" className="botao botao-principal" onClick={() => setNovo(true)}>
            Não estou na lista
          </button>
        </div>
      )}
      <p role="alert" className="pl-1 text-erro empty:hidden">
        {erro}
      </p>
    </main>
  );
}
