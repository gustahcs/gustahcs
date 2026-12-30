import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { editarEvento } from "@/app/acoes";
import { FormularioEvento } from "@/components/formulario-evento";
import { ZonaDeRisco } from "@/components/zona-de-risco";
import { souOrganizador } from "@/lib/evento";
import { configSupabase } from "@/servidor/config";
import { buscarEvento } from "@/servidor/eventos";
import { temSessao } from "@/servidor/supabase";

export const metadata: Metadata = { title: "Editar evento | Racha", robots: { index: false, follow: false } };

export default async function EditarEvento({ params }: PageProps<"/e/[codigo]/editar">) {
  const { codigo } = await params;
  const dados = configSupabase() && (await temSessao()) ? await buscarEvento(codigo) : null;
  if (!dados || !souOrganizador(dados)) redirect("/");
  const { evento } = dados;
  return (
    <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-11 pb-15">
      <h1 className="pl-1 text-[34px] leading-tight font-bold tracking-tight">Editar evento</h1>
      <FormularioEvento
        acao={editarEvento.bind(null, evento.id, evento.codigo)}
        evento={evento}
        voltar={`/e/${evento.codigo}`}
      />
      <ZonaDeRisco eventoId={evento.id} />
    </main>
  );
}
