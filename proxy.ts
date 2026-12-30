import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { configSupabase, OPCOES_COOKIE } from "@/servidor/config";

/** Renova a sessão e define quais scripts a página pode rodar. Permissões são conferidas no banco. */
export async function proxy(pedido: NextRequest) {
  const config = configSupabase();
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const politica = politicaDeConteudo(nonce, config?.url);

  const responder = () => {
    const cabecalhos = new Headers(pedido.headers);
    cabecalhos.set("Content-Security-Policy", politica);
    return NextResponse.next({ request: { headers: cabecalhos } });
  };
  let resposta = responder();

  if (config && pedido.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const cliente = createServerClient(config.url, config.chave, {
      cookieOptions: OPCOES_COOKIE,
      cookies: {
        getAll: () => pedido.cookies.getAll(),
        setAll: (novos, cabecalhos) => {
          novos.forEach(({ name, value }) => pedido.cookies.set(name, value));
          resposta = responder();
          novos.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
          Object.entries(cabecalhos ?? {}).forEach(([k, v]) => resposta.headers.set(k, v));
        },
      },
    });
    await cliente.auth.getClaims();
  }
  resposta.headers.set("Content-Security-Policy", politica);
  return resposta;
}

function politicaDeConteudo(nonce: string, supabase?: string): string {
  const dev = process.env.NODE_ENV === "development";
  const conexoes = supabase ? ` ${supabase} ${supabase.replace(/^http/, "ws")}` : "";
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self'",
    `connect-src 'self'${conexoes}${dev ? " ws:" : ""}`,
    "font-src 'self'",
    "manifest-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
