import type { NextConfig } from "next";

const cabecalhosDeSeguranca = [
  // Não limita scripts: isso exigiria nonce e tiraria as páginas do cache.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  // O link do evento dá acesso a ele: não pode ir para outros sites.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
];

const nextConfig: NextConfig = {
  // As instruções para agentes ficam no CLAUDE.md, mantido à mão.
  agentRules: false,
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: cabecalhosDeSeguranca }],
};

export default nextConfig;
