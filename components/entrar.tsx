"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { abrirSessao, salvarNome } from "@/app/acoes";

let cliente: Promise<SupabaseClient> | undefined;

/**
 * A sessão é pedida direto do navegador para que o limite por IP valha para cada pessoa.
 * Ela não fica guardada aqui: vai para um cookie que os scripts não leem.
 */
function supabase() {
  return (cliente ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }),
  ));
}

/** Primeiro acesso neste aparelho. O convidado só toca em Entrar: o nome ele escolhe na lista. */
export function Entrar({ convite = false }: { convite?: boolean }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    void supabase();
  }, []);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado) return;
    const dados = new FormData(e.currentTarget);
    setErro("");
    setOcupado(true);
    try {
      const { data, error } = await (await supabase()).auth.signInAnonymously();
      if (error || !data.session) {
        setErro(error?.status === 429 ? "Muitos acessos. Espere um pouco." : "Não consegui entrar. Tente de novo.");
        return setOcupado(false);
      }
      const falha =
        (await abrirSessao(data.session.access_token, data.session.refresh_token)) ??
        (convite ? null : await salvarNome(null, dados));
      if (falha) {
        setErro(falha.erro);
        return setOcupado(false);
      }
      // A página toda recarrega para que o servidor mostre o que a sessão permite.
      location.reload();
    } catch {
      setErro("Sem conexão. Tente de novo.");
      setOcupado(false);
    }
  }

  return (
    <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-[18vh] pb-15">
      <div className="grid gap-2 text-center">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">{convite ? "Você foi convidado" : "Racha"}</h1>
        <p className="text-[15px] text-suave">
          {convite ? "Sem cadastro e sem senha." : "Organize um evento entre amigos e divida os custos."}
        </p>
      </div>
      <form onSubmit={entrar} className="grid gap-5">
        {!convite && (
          <div className="grupo">
            <label className="linha">
              <span>Seu nome</span>
              <input
                name="nome"
                required
                maxLength={30}
                autoComplete="given-name"
                className="min-h-8 min-w-0 flex-1 bg-transparent text-right"
              />
            </label>
          </div>
        )}
        <button className="botao botao-principal min-h-[50px]" disabled={ocupado}>
          {ocupado ? "Entrando…" : "Entrar"}
        </button>
      </form>
      <p role="alert" className="text-center text-erro empty:hidden">
        {erro}
      </p>
      {!convite && (
        <Link href="/exemplo" className="botao-texto text-center">
          Ver um evento de exemplo
        </Link>
      )}
    </main>
  );
}
