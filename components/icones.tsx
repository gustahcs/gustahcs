const TRACOS = {
  enviar: "M12 19V5M6 11l6-6 6 6",
  fechar: "M7 7l10 10M17 7L7 17",
  avancar: "M9 5l7 7-7 7",
  voltar: "M15 5l-7 7 7 7",
  certo: "M5 12.5l4.5 4.5L19 7.5",
};

export function Icone({ nome, className = "size-[22px]" }: { nome: keyof typeof TRACOS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`flex-none fill-none stroke-current stroke-2 ${className}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={TRACOS[nome]} />
    </svg>
  );
}
