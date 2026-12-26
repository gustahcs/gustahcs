import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Racha",
  description: "Organize um evento entre amigos e divida os custos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-grupo font-sans text-[17px] leading-[1.3] text-tinta antialiased">
        {children}
      </body>
    </html>
  );
}
