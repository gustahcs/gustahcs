import type { NextConfig } from "next";

const cabecalhosDeSeguranca = [
  // A política de scripts e conexões fica no proxy.ts, que muda a cada resposta.
  // O link do evento dá acesso a ele: não pode ir para outros sites.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
];

const nextConfig: NextConfig = {
  // As instruções para agentes ficam no CLAUDE.md, mantido à mão.
  agentRules: false,
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: cabecalhosDeSeguranca }],
};

export default nextConfig;
