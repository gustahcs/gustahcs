import type { Metadata } from "next";
import { EventoExemplo } from "./evento-exemplo";

export const metadata: Metadata = { title: "Evento de exemplo | Racha" };

export default function PaginaExemplo() {
  return <EventoExemplo />;
}
