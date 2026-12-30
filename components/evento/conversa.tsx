"use client";

import { type FormEvent, type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import { Icone } from "@/components/icones";
import { formatarReais } from "@/lib/dinheiro";
import { type Mensagem, nomeDe, podeApagarGasto } from "@/lib/evento";
import { lerMensagemSimples } from "@/lib/mensagem";
import type { PropsAba } from "./tipos";

const CONVITE = {
  ambos: "Comprou algo ou fez o Pix? Me diga o que foi e quanto deu.",
  pix: "Fez o Pix? Me avise aqui.",
  compra: "Comprou algo? Me diga o que foi e quanto deu.",
};

const BALAO = "w-fit max-w-[80%] rounded-[20px] px-3.5 py-[9px] whitespace-pre-line wrap-anywhere";

export function Conversa({ dados, fazer }: Omit<PropsAba, "avisar">) {
  const [texto, setTexto] = useState("");
  const [duvida, setDuvida] = useState<{ texto: string; valor: number } | null>(null);
  const painel = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  const total = dados.mensagens.length;
  useLayoutEffect(() => {
    const p = painel.current;
    if (p) p.scrollTop = p.scrollHeight;
  }, [total, duvida]);

  function enviar(e?: FormEvent) {
    e?.preventDefault();
    const limpo = texto.trim();
    if (!limpo) return;
    setTexto("");
    const lido = lerMensagemSimples(limpo);
    if (lido?.duvidoso) return setDuvida({ texto: limpo, valor: lido.valor });
    setDuvida(null);
    fazer({ tipo: "mensagem", texto: limpo, confirmada: false });
  }

  function aoTeclar(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    }
  }

  return (
    <div className="relative flex h-full flex-col bg-fundo">
      <div ref={painel} role="log" aria-label="Conversa" className="min-h-0 flex-1 overflow-y-auto px-4 pt-[18px] pb-3">
        <div className={`${BALAO} mb-2 bg-preenchido`}>{CONVITE[dados.evento.modo]}</div>
        {dados.mensagens.map((m) => (
          <Balao key={m.id} m={m} dados={dados} fazer={fazer} />
        ))}
        {duvida && (
          <>
            <div className={`${BALAO} mb-2 ml-auto bg-azul text-white`}>{duvida.texto}</div>
            <div className={`${BALAO} bg-preenchido`}>
              Deu {formatarReais(duvida.valor)} no total?
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="botao botao-principal"
                  onClick={() => {
                    fazer({ tipo: "mensagem", texto: duvida.texto, confirmada: true });
                    setDuvida(null);
                  }}
                >
                  Sim, anotar
                </button>
                <button
                  type="button"
                  className="botao bg-celula"
                  onClick={() => {
                    setTexto(`${duvida.texto}, deu `);
                    setDuvida(null);
                    campo.current?.focus();
                  }}
                >
                  Não, corrigir
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      <form
        onSubmit={enviar}
        className="vidro mx-2.5 mb-[max(12px,env(safe-area-inset-bottom))] flex items-end gap-0.5 rounded-[26px] border-[0.5px] border-borda p-1 pl-3 shadow-[0_4px_18px_#00000014] focus-within:border-link"
      >
        <textarea
          ref={campo}
          rows={1}
          value={texto}
          maxLength={1000}
          enterKeyHint="send"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={aoTeclar}
          aria-label="Mensagem"
          placeholder="Comprei a carne, deu 120"
          className="field-sizing-content max-h-[130px] min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1.5 py-[11px] focus-visible:outline-none"
        />
        <button aria-label="Enviar" className="botao botao-principal size-11 flex-none p-0">
          <Icone nome="enviar" />
        </button>
      </form>
    </div>
  );
}

function Balao({ m, dados, fazer }: { m: Mensagem } & Pick<PropsAba, "dados" | "fazer">) {
  const minha = !m.doAssistente && m.convidadoId === dados.euId;
  const gasto = dados.gastos.find((g) => g.id === m.registro?.gastoId);
  const riscado = m.desfeita ? "line-through" : "";
  return (
    <div className={`${BALAO} mb-2 ${minha ? "ml-auto bg-azul text-white" : "bg-preenchido"}`}>
      {!m.doAssistente && !minha && (
        <small className="block text-[13px] text-suave">{nomeDe(dados, m.convidadoId)}</small>
      )}
      {m.texto}
      {m.registro && (
        <>
          <div className="mt-2 flex justify-between gap-5 border-t-[0.5px] border-linha pt-2 tabular-nums">
            <span className={riscado}>{m.registro.rotulo}</span>
            <span className={`whitespace-nowrap ${riscado}`}>{formatarReais(m.registro.valor)}</span>
          </div>
          {m.desfeita && <small className="block text-[13px] text-suave">Desfeito</small>}
          {gasto && podeApagarGasto(dados, gasto) && (
            <button
              type="button"
              className="botao-texto px-0 text-[15px]"
              onClick={() => fazer({ tipo: "desfazer", mensagemId: m.id })}
            >
              Desfazer
            </button>
          )}
        </>
      )}
    </div>
  );
}
