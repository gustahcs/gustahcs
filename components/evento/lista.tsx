"use client";

import { type FormEvent, useState } from "react";
import { Icone } from "@/components/icones";
import { souOrganizador } from "@/lib/evento";
import { Avatar } from "./avatar";
import type { PropsAba } from "./tipos";

export function Lista({ dados, fazer }: Omit<PropsAba, "avisar">) {
  const adm = souOrganizador(dados);
  return (
    <>
      <h2 className="mb-2.5 pl-1 text-[22px] font-bold">O que levar</h2>
      <div className="grupo">
        {dados.itens.length === 0 && <p className="linha text-[15px] text-suave">Nada pedido ainda.</p>}
        {dados.itens.map((i) => (
          <div key={i.id} className="linha">
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 wrap-anywhere">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={i.feito}
                onChange={(e) => fazer({ tipo: "marcarItem", itemId: i.id, feito: e.target.checked })}
              />
              <span className="grid size-[26px] flex-none place-items-center rounded-full border-[1.5px] border-suave text-transparent peer-checked:border-azul peer-checked:bg-azul peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-link">
                <Icone nome="certo" className="size-4" />
              </span>
              {i.nome}
            </label>
            <select
              aria-label={`Quem leva ${i.nome}`}
              className="min-h-11 max-w-[44%] bg-celula text-right text-suave"
              value={i.convidadoId ?? ""}
              onChange={(e) =>
                fazer({ tipo: "atribuirItem", itemId: i.id, convidadoId: e.target.value || null })
              }
            >
              <option value="">Escolher</option>
              {dados.convidados.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
            {adm && (
              <BotaoTirar rotulo={`Apagar ${i.nome}`} aoTocar={() => fazer({ tipo: "apagarItem", itemId: i.id })} />
            )}
          </div>
        ))}
      </div>
      {adm && <Adicionar rotulo="Novo item" max={60} aoAdicionar={(nome) => fazer({ tipo: "adicionarItem", nome })} />}

      <h2 className="mt-7 mb-2.5 pl-1 text-[22px] font-bold">Quem vai</h2>
      <div className="grupo">
        {dados.convidados.map((c) => (
          <div key={c.id} className="linha">
            <Avatar nome={c.nome} />
            <div className="min-w-0 flex-1 wrap-anywhere">
              {c.nome}
              {(c.organiza || c.isento) && (
                <span className="block text-[15px] text-suave">
                  {[c.organiza && "Organiza", c.isento && "Não paga"].filter(Boolean).join(", ")}
                </span>
              )}
            </div>
            {adm && (
              <>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!c.isento}
                  aria-label={`${c.nome} entra na conta`}
                  onClick={() => fazer({ tipo: "isentar", convidadoId: c.id, isento: !c.isento })}
                  className={`relative h-[31px] w-[51px] flex-none rounded-2xl before:absolute before:inset-x-0 before:-inset-y-[7px] after:absolute after:top-0.5 after:left-0.5 after:size-[27px] after:rounded-full after:bg-white after:shadow-[0_2px_6px_#0003] after:transition-transform motion-reduce:after:transition-none ${c.isento ? "bg-desligado" : "bg-ok after:translate-x-5"}`}
                />
                {c.organiza ? (
                  <span className="w-8 flex-none" />
                ) : (
                  <BotaoTirar
                    rotulo={`Tirar ${c.nome}`}
                    aoTocar={() => fazer({ tipo: "tirarConvidado", convidadoId: c.id })}
                  />
                )}
              </>
            )}
          </div>
        ))}
      </div>
      {adm && (
        <>
          <p className="px-4 pt-2 text-[13px] text-suave">Desligue quem não entra na conta, como crianças.</p>
          <Adicionar rotulo="Nome" max={30} aoAdicionar={(nome) => fazer({ tipo: "adicionarConvidado", nome })} />
        </>
      )}
    </>
  );
}

export function BotaoTirar({ rotulo, aoTocar }: { rotulo: string; aoTocar: () => void }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      onClick={aoTocar}
      className="-mr-3 grid size-11 flex-none place-items-center text-suave"
    >
      <Icone nome="fechar" />
    </button>
  );
}

function Adicionar({ rotulo, max, aoAdicionar }: { rotulo: string; max: number; aoAdicionar: (nome: string) => void }) {
  const [nome, setNome] = useState("");
  function adicionar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    aoAdicionar(nome.trim());
    setNome("");
  }
  return (
    <form onSubmit={adicionar} className="mt-2.5 flex gap-2.5">
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        maxLength={max}
        aria-label={rotulo}
        placeholder={rotulo}
        className="min-h-11 min-w-0 flex-1 rounded-[22px] bg-celula px-4"
      />
      <button className="botao">Adicionar</button>
    </form>
  );
}
