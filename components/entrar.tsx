"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { abrirSessao } from "@/app/acoes";
import { formatarCelular, lerCelular } from "@/lib/celular";

const ESPERA = 60;
let cliente: Promise<SupabaseClient> | undefined;

/**
 * O código é pedido direto do navegador para que o limite por IP valha para cada pessoa.
 * A sessão não fica guardada aqui: vai para um cookie que os scripts não leem.
 */
function supabase() {
  return (cliente ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }),
  ));
}

export function Entrar({ titulo, exemplo = false }: { titulo: string; exemplo?: boolean }) {
  const [celular, setCelular] = useState("");
  const [codigo, setCodigo] = useState("");
  const [etapa, setEtapa] = useState<"celular" | "codigo">("celular");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [espera, setEspera] = useState(0);
  const campoCodigo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void supabase();
  }, []);
  useEffect(() => {
    if (etapa === "codigo") campoCodigo.current?.focus();
  }, [etapa]);
  useEffect(() => {
    if (!espera) return;
    const t = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function pedirCodigo(e?: FormEvent) {
    e?.preventDefault();
    if (ocupado) return;
    const phone = lerCelular(celular);
    if (!phone) return setErro("Digite o celular com DDD.");
    setErro("");
    setOcupado(true);
    try {
      const { error } = await (await supabase()).auth.signInWithOtp({ phone });
      if (error) {
        setErro(
          error.status === 429
            ? "Muitos pedidos. Espere um pouco e tente de novo."
            : "Não consegui mandar o código. Confira o número.",
        );
        return;
      }
      setCodigo("");
      setEtapa("codigo");
      setEspera(ESPERA);
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function confirmar(token: string) {
    const phone = lerCelular(celular);
    if (!phone || token.length !== 6 || ocupado) return;
    setErro("");
    setOcupado(true);
    try {
      const { data, error } = await (await supabase()).auth.verifyOtp({ phone, token, type: "sms" });
      if (error || !data.session) {
        setErro(error?.status === 429 ? "Muitas tentativas. Espere um pouco." : "Código errado ou vencido.");
        setCodigo("");
        setOcupado(false);
        return;
      }
      const falha = await abrirSessao(data.session.access_token, data.session.refresh_token);
      if (falha) {
        setErro(falha.erro);
        setOcupado(false);
        return;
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
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">{titulo}</h1>
        <p className="text-[15px] text-suave">
          {etapa === "celular"
            ? "Sem senha. Mandamos um código para o seu celular."
            : `Digite o código que mandamos para ${celular}.`}
        </p>
      </div>

      {etapa === "celular" ? (
        <form onSubmit={pedirCodigo} className="grid gap-5">
          <div className="grupo">
            <label className="linha">
              <span>Celular</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={celular}
                onChange={(e) => setCelular(formatarCelular(e.target.value))}
                placeholder="(65) 99999-9999"
                className="min-h-8 min-w-0 flex-1 bg-transparent text-right"
              />
            </label>
          </div>
          <button className="botao botao-principal min-h-[50px]" disabled={ocupado}>
            {ocupado ? "Mandando…" : "Receber código"}
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void confirmar(codigo);
          }}
          className="grid gap-5"
        >
          <input
            ref={campoCodigo}
            aria-label="Código"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={codigo}
            onChange={(e) => {
              const novo = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCodigo(novo);
              if (novo.length === 6) void confirmar(novo);
            }}
            placeholder="000000"
            className="grupo min-h-[60px] w-full text-center text-[28px] tracking-[0.3em] tabular-nums"
          />
          <button className="botao botao-principal min-h-[50px]" disabled={ocupado || codigo.length < 6}>
            {ocupado ? "Entrando…" : "Entrar"}
          </button>
          <div className="flex justify-center gap-4">
            <button type="button" className="botao-texto" onClick={() => setEtapa("celular")}>
              Trocar número
            </button>
            <button
              type="button"
              className="botao-texto disabled:text-suave"
              disabled={espera > 0 || ocupado}
              onClick={() => pedirCodigo()}
            >
              {espera > 0 ? `Mandar outro em ${espera}s` : "Mandar outro"}
            </button>
          </div>
          <p className="text-center text-[13px] text-suave">Não passe o código para ninguém, nem para quem organiza.</p>
        </form>
      )}
      <p role="alert" className="text-center text-erro empty:hidden">
        {erro}
      </p>
      {exemplo && (
        <Link href="/exemplo" className="botao-texto text-center">
          Ver um evento de exemplo
        </Link>
      )}
    </main>
  );
}
