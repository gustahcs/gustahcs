"use client";

import Link from "next/link";
import { useActionState } from "react";
import { formatarCelular } from "@/lib/celular";
import type { Evento } from "@/lib/evento";

export type EstadoFormulario = { erro: string; campos: Record<string, string> } | null;

interface Props {
  acao: (estado: EstadoFormulario, dados: FormData) => Promise<EstadoFormulario>;
  /** Presente ao editar. */
  evento?: Evento;
  voltar: string;
}

const CAMPO = "min-h-8 min-w-0 flex-1 bg-transparent text-right";

export function FormularioEvento({ acao, evento, voltar }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, null);
  const inicial: Record<string, string> = estado?.campos ?? {
    nome: evento?.nome ?? "",
    quando: evento?.quando ?? "",
    onde: evento?.onde ?? "",
    valor: evento?.valorPorPessoa ? (evento.valorPorPessoa / 100).toLocaleString("pt-BR") : "",
    modo: evento?.modo ?? "ambos",
    tipoChave: evento?.tipoChave ?? "celular",
    chavePix: evento?.tipoChave === "celular" ? formatarCelular(evento.chavePix) : (evento?.chavePix ?? ""),
  };

  return (
    // A chave refaz os campos com o que a pessoa digitou quando há erro.
    <form key={JSON.stringify(estado)} action={enviar} className="grid gap-[22px]">
      <div className="grupo">
        <label className="linha">
          <span>Nome</span>
          <input name="nome" defaultValue={inicial.nome} maxLength={60} required placeholder="Churrasco" className={CAMPO} />
        </label>
        <label className="linha">
          <span>Quando</span>
          <input name="quando" defaultValue={inicial.quando} maxLength={60} placeholder="sábado, 15h" className={CAMPO} />
        </label>
        <label className="linha">
          <span>Onde</span>
          <input name="onde" defaultValue={inicial.onde} maxLength={100} placeholder="Opcional" className={CAMPO} />
        </label>
      </div>

      <div>
        <div className="grupo">
          <label className="linha">
            <span>Cada um ajuda com</span>
            <input name="valor" defaultValue={inicial.valor} inputMode="decimal" placeholder="R$" className={CAMPO} />
          </label>
        </div>
        <p className="px-4 pt-2 text-[13px] text-suave">Deixe vazio para dividir o total no final.</p>
      </div>

      {!evento && (
        <>
          <label>
            <span className="block px-4 pb-[7px] text-[15px] text-suave">O que levar, um por linha</span>
            <textarea
              name="itens"
              defaultValue={inicial.itens}
              rows={4}
              maxLength={15000}
              placeholder={"Carvão: Léo\nCarne: Ana\nGelo"}
              className="grupo block w-full resize-none px-4 py-3"
            />
          </label>
          <label>
            <span className="block px-4 pb-[7px] text-[15px] text-suave">Quem vai, separado por vírgula</span>
            <textarea
              name="convidados"
              defaultValue={inicial.convidados}
              rows={2}
              maxLength={4000}
              placeholder="Léo, Ana, Bia"
              className="grupo block w-full resize-none px-4 py-3"
            />
          </label>
        </>
      )}

      <details open={Boolean(estado?.erro && inicial.chavePix)}>
        <summary className="px-1 py-3 text-link">Pix e forma de ajudar</summary>
        <div className="grupo">
          <label className="linha">
            <span>Ajuda</span>
            <select name="modo" defaultValue={inicial.modo} className={CAMPO}>
              <option value="ambos">Pix ou compra</option>
              <option value="pix">Só Pix</option>
              <option value="compra">Só compra</option>
            </select>
          </label>
          <label className="linha">
            <span>Tipo da chave</span>
            <select name="tipoChave" defaultValue={inicial.tipoChave} className={CAMPO}>
              <option value="celular">Celular</option>
              <option value="email">E-mail</option>
              <option value="cpf">CPF</option>
              <option value="aleatoria">Aleatória</option>
            </select>
          </label>
          <label className="linha">
            <span>Chave Pix</span>
            <input name="chavePix" defaultValue={inicial.chavePix} maxLength={100} autoComplete="off" placeholder="Para você receber" className={CAMPO} />
          </label>
        </div>
        <p className="px-4 pt-2 text-[13px] text-suave">Quem entrar no evento vê essa chave. A aleatória protege seus dados.</p>
      </details>

      <p role="alert" className="pl-1 text-erro empty:hidden">
        {estado?.erro}
      </p>
      <div className="grid gap-2">
        <button className="botao botao-principal min-h-[50px]" disabled={enviando}>
          {enviando ? "Salvando…" : evento ? "Salvar" : "Criar evento"}
        </button>
        <Link href={voltar} className="botao-texto text-center">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
