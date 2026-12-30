"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useState } from "react";
import { executar } from "@/app/acoes";
import { type Acao, aplicarAcao, type DadosEvento } from "@/lib/evento";
import { TelaEvento } from "./tela-evento";

/** A tela responde na hora e o servidor confirma em seguida. */
export function EventoAoVivo({ dados }: { dados: DadosEvento }) {
  const [vistos, adiantar] = useOptimistic(dados, (d, p: { acao: Acao; id: string }) =>
    aplicarAcao(d, p.acao, p.id),
  );
  const [falha, setFalha] = useState<{ texto: string } | null>(null);
  useMudancas(dados.evento.id);

  function fazer(acao: Acao) {
    startTransition(async () => {
      adiantar({ acao, id: crypto.randomUUID() });
      const r = await executar(dados.evento.id, acao).catch(() => ({ erro: "Sem conexão. Tente de novo." }));
      if (r) startTransition(() => setFalha({ texto: r.erro }));
    });
  }
  return <TelaEvento dados={vistos} fazer={fazer} falha={falha} />;
}

/** Relê o evento quando alguém muda algo. O aviso não traz dados. */
function useMudancas(eventoId: string) {
  const router = useRouter();
  useEffect(() => {
    let encerrar: (() => void) | undefined;
    let ativo = true;
    let pausa: ReturnType<typeof setTimeout> | undefined;
    const reler = () => {
      clearTimeout(pausa);
      pausa = setTimeout(() => startTransition(() => router.refresh()), 300);
    };
    const aoVoltar = () => document.visibilityState === "visible" && reler();
    document.addEventListener("visibilitychange", aoVoltar);

    void import("@supabase/supabase-js").then(({ createClient }) => {
      if (!ativo) return;
      let guardado = { passe: "", ate: 0 };
      const cliente = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
          accessToken: async () => {
            if (Date.now() < guardado.ate) return guardado.passe;
            const r = await fetch("/api/tempo-real");
            const corpo: { passe: string | null } | null = r.ok ? await r.json() : null;
            guardado = { passe: corpo?.passe ?? "", ate: Date.now() + 60_000 };
            return guardado.passe || null;
          },
        },
      );
      const canal = cliente.channel(`evento:${eventoId}`, { config: { private: true } });
      canal.on("broadcast", { event: "mudou" }, reler);
      void cliente.realtime.setAuth().then(() => ativo && canal.subscribe());
      encerrar = () => void cliente.removeChannel(canal);
    });
    return () => {
      ativo = false;
      clearTimeout(pausa);
      document.removeEventListener("visibilitychange", aoVoltar);
      encerrar?.();
    };
  }, [eventoId, router]);
}
