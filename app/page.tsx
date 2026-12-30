import Link from "next/link";
import { Entrar } from "@/components/entrar";
import { Icone } from "@/components/icones";
import { PedirNome } from "@/components/pedir-nome";
import { configSupabase } from "@/servidor/config";
import { listarEventos, meuNome } from "@/servidor/eventos";
import { temSessao } from "@/servidor/supabase";
import { sair } from "./acoes";

export default async function Inicio() {
  if (!configSupabase()) return <SemBanco />;
  if (!(await temSessao())) return <Entrar titulo="Entre com seu celular" exemplo />;
  const [nome, eventos] = await Promise.all([meuNome(), listarEventos()]);
  if (!nome) return <PedirNome />;

  return (
    <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-11 pb-15">
      <div className="flex items-center justify-between pl-1">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">Eventos</h1>
        <form action={sair}>
          <button className="botao-texto">Sair</button>
        </form>
      </div>
      {eventos.length > 0 ? (
        <div className="grupo">
          {eventos.map((e) => (
            <Link key={e.codigo} href={`/e/${e.codigo}`} className="linha">
              <span className="min-w-0 flex-1 wrap-anywhere">
                {e.nome}
                <span className="block text-[15px] text-suave">
                  {[e.quando || "Sem data", e.onde].filter(Boolean).join(", ")}
                </span>
              </span>
              <Icone nome="avancar" className="size-[18px] text-suave" />
            </Link>
          ))}
        </div>
      ) : (
        <p className="pl-1 text-suave">Nenhum evento ainda.</p>
      )}
      <Link href="/novo" className="botao botao-principal min-h-[50px]">
        Novo evento
      </Link>
    </main>
  );
}

function SemBanco() {
  return (
    <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-[18vh] text-center">
      <h1 className="text-[34px] leading-tight font-bold tracking-tight">Racha</h1>
      <p className="text-[15px] text-suave">Organize um evento entre amigos e divida os custos.</p>
      <Link href="/exemplo" className="botao botao-principal min-h-[50px]">
        Ver um evento de exemplo
      </Link>
      <p className="text-[13px] text-suave">A entrada com celular ainda não está ligada neste endereço.</p>
    </main>
  );
}
