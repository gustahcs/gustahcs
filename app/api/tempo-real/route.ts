import { banco, temSessao } from "@/servidor/supabase";

/** Passe de curta duração para ouvir as mudanças do evento. O de renovação nunca sai do cookie. */
export async function GET(pedido: Request) {
  const semCache = { "Cache-Control": "no-store" };
  if (pedido.headers.get("sec-fetch-site") !== "same-origin" || !(await temSessao())) {
    return Response.json(null, { status: 403, headers: semCache });
  }
  const { data } = await (await banco()).auth.getSession();
  return Response.json({ passe: data.session?.access_token ?? null }, { headers: semCache });
}
