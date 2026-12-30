export function Avatar({ nome }: { nome: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-9 flex-none place-items-center rounded-full bg-avatar text-[15px] font-semibold text-white"
    >
      {[...nome][0]?.toUpperCase()}
    </span>
  );
}
