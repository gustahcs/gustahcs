import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Entrar } from "@/components/entrar";
import { EventoAoVivo } from "@/components/evento/evento-ao-vivo";
import { QuemEVoce } from "@/components/quem-e-voce";
import { configSupabase } from "@/servidor/config";
import { buscarEvento, meuNome, verConvite } from "@/servidor/eventos";
import { temSessao } from "@/servidor/supabase";

// Igual para todo evento: a prévia do link no WhatsApp não revela nada.
export const metadata: Metadata = {
  title: "Racha: você foi convidado",
  robots: { index: false, follow: false },
};

export default async function PaginaEvento({ params }: PageProps<"/e/[codigo]">) {
  const { codigo } = await params;
  if (!configSupabase()) redirect("/");
  if (!(await temSessao())) return <Entrar titulo="Você foi convidado" />;

  const dados = await buscarEvento(codigo);
  if (dados) return <EventoAoVivo dados={dados} />;

  const [convite, nome] = await Promise.all([verConvite(codigo), meuNome()]);
  if (!convite || "erro" in convite) {
    return (
      <main className="mx-auto grid max-w-[520px] gap-5 px-4 pt-[18vh] text-center">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">
          {convite ? "Espere um pouco" : "Esse link não vale mais"}
        </h1>
        <p className="text-suave">{convite?.erro ?? "Peça o link novo a quem organiza."}</p>
        <Link href="/" className="botao-texto">
          Ver meus eventos
        </Link>
      </main>
    );
  }
  return <QuemEVoce codigo={codigo} evento={convite.nome} livres={convite.livres} meuNome={nome} />;
}
