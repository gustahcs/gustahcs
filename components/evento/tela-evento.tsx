"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icone } from "@/components/icones";
import { type Acao, type DadosEvento, motivoParaRecusar, souOrganizador } from "@/lib/evento";
import { Contas } from "./contas";
import { Conversa } from "./conversa";
import { Lista } from "./lista";

const ABAS = { conversa: "Conversa", lista: "Lista", contas: "Contas" };
type Aba = keyof typeof ABAS;

interface Props {
  dados: DadosEvento;
  fazer: (acao: Acao) => void;
  /** Mensagem de fora da tela, como uma falha ao salvar. */
  falha?: { texto: string } | null;
}

export function TelaEvento({ dados, fazer, falha = null }: Props) {
  const [aba, setAba] = useState<Aba>("conversa");
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  const [falhaVista, setFalhaVista] = useState(falha);
  if (falha !== falhaVista) {
    setFalhaVista(falha);
    setAviso(falha);
  }
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(t);
  }, [aviso]);

  const { evento } = dados;
  const avisar = (texto: string) => setAviso({ texto });
  function tentar(acao: Acao) {
    const motivo = motivoParaRecusar(dados, acao);
    if (motivo) avisar(motivo);
    else fazer(acao);
  }
  const painel = (id: Aba) => `h-full min-h-0 ${aba === id ? "" : "max-largo:hidden"}`;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="vidro z-10 border-b-[0.5px] border-borda">
        <div className="grid h-[60px] grid-cols-[76px_minmax(0,1fr)_76px] items-center px-1.5">
          <Link href="/" aria-label="Voltar" className="botao-texto grid w-11 place-items-center">
            <Icone nome="voltar" />
          </Link>
          <div className="text-center">
            <h1 className="truncate text-[17px] font-semibold">{evento.nome}</h1>
            <p className="truncate text-[13px] text-suave">
              {[evento.quando, evento.onde].filter(Boolean).join(", ")}
            </p>
          </div>
          {souOrganizador(dados) && evento.codigo && (
            <Link href={`/e/${evento.codigo}/editar`} className="botao-texto flex items-center justify-self-end">
              Editar
            </Link>
          )}
        </div>
        <nav aria-label="Partes do evento" className="mx-4 mb-2.5 flex gap-0.5 rounded-[20px] bg-trilho p-0.5 largo:hidden">
          {(Object.keys(ABAS) as Aba[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={aba === id}
              onClick={() => setAba(id)}
              className={`relative min-h-9 flex-1 rounded-[18px] text-[15px] after:absolute after:-inset-y-1.5 after:inset-x-0 ${aba === id ? "bg-aba font-semibold shadow-[0_1px_4px_#0000001f]" : "font-medium"}`}
            >
              {ABAS[id]}
            </button>
          ))}
        </nav>
      </header>
      <main className="min-h-0 flex-1 largo:grid largo:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-label="Conversa" className={painel("conversa")}>
          <Conversa dados={dados} fazer={tentar} />
        </section>
        <div className={`h-full min-h-0 largo:overflow-y-auto largo:border-l-[0.5px] largo:border-linha ${aba === "conversa" ? "max-largo:hidden" : ""}`}>
          <section aria-label="Contas" className={`${painel("contas")} overflow-y-auto px-4 pt-[18px] pb-10 largo:h-auto largo:overflow-visible largo:px-5`}>
            <Contas dados={dados} fazer={tentar} avisar={avisar} />
          </section>
          <section aria-label="Lista" className={`${painel("lista")} overflow-y-auto px-4 pt-[18px] pb-10 largo:h-auto largo:overflow-visible largo:px-5`}>
            <Lista dados={dados} fazer={tentar} />
          </section>
        </div>
      </main>
      <Aviso texto={aviso?.texto} />
    </div>
  );
}

function Aviso({ texto }: { texto?: string }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-4 z-20 flex justify-center">
      {texto && (
        <span className="rounded-[22px] bg-[light-dark(#1c1c1e,#e5e5ea)] px-5 py-3 text-[15px] text-[light-dark(#fff,#000)]">
          {texto}
        </span>
      )}
    </div>
  );
}
