import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Racha",
  description: "Organize um evento entre amigos e divida os custos.",
  formatDetection: { telephone: false },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Cada resposta leva um código próprio que libera os scripts (veja proxy.ts).
  await connection();
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-grupo font-sans text-[17px] leading-[1.3] text-tinta antialiased">
        {children}
      </body>
    </html>
  );
}
