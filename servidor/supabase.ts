import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "./banco";
import { configSupabase, OPCOES_COOKIE } from "./config";

/** Cliente com a sessão de quem fez o pedido. As regras do banco valem para ele. */
export const banco = cache(async () => {
  const config = configSupabase();
  if (!config) throw new Error("Supabase não configurado: veja .env.example.");
  const guardados = await cookies();
  return createServerClient<Database>(config.url, config.chave, {
    cookieOptions: OPCOES_COOKIE,
    cookies: {
      getAll: () => guardados.getAll(),
      setAll: (novos) => {
        try {
          novos.forEach(({ name, value, options }) => guardados.set(name, value, options));
        } catch {
          // Páginas não gravam cookies; o proxy já renovou a sessão.
        }
      },
    },
  });
});

/** Confere a assinatura da sessão. O banco confere de novo a cada consulta. */
export const temSessao = cache(async () => {
  const { data } = await (await banco()).auth.getClaims();
  return Boolean(data?.claims.is_anonymous);
});
