import { redirect } from "next/navigation";
import { criarEvento } from "@/app/acoes";
import { FormularioEvento } from "@/components/formulario-evento";
import { configSupabase } from "@/servidor/config";
import { meuNome } from "@/servidor/eventos";
import { temSessao } from "@/servidor/supabase";

export default async function NovoEvento() {
  if (!configSupabase() || !(await temSessao()) || !(await meuNome())) redirect("/");
  return (
    <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-11 pb-15">
      <h1 className="pl-1 text-[34px] leading-tight font-bold tracking-tight">Novo evento</h1>
      <FormularioEvento acao={criarEvento} voltar="/" />
    </main>
  );
}
