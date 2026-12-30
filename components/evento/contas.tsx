"use client";

import { useState } from "react";
import { formatarReais } from "@/lib/dinheiro";
import {
  contasDe,
  type DadosEvento,
  euSou,
  nomeDe,
  podeApagarGasto,
  souOrganizador,
  textoConvite,
  textoResumo,
} from "@/lib/evento";
import { gerarCodigoPix } from "@/lib/pix";
import { Avatar } from "./avatar";
import { BotaoTirar } from "./lista";
import type { PropsAba } from "./tipos";

const linkDo = (d: DadosEvento) => (d.evento.codigo ? `${location.origin}/e/${d.evento.codigo}` : "");

export function Contas({ dados, fazer, avisar }: PropsAba) {
  const [resumo, setResumo] = useState(false);
  const { evento, convidados, gastos } = dados;
  const adm = souOrganizador(dados);
  const contas = contasDe(dados);
  const diferenca = contas.combinado - contas.totalCompras;
  const tudoCerto = gastos.length > 0 && convidados.length > 1 && contas.emDia === convidados.length;

  async function copiar(texto: string, aviso: string) {
    try {
      await navigator.clipboard.writeText(texto);
      avisar(aviso);
    } catch {
      avisar("Não consegui copiar neste aparelho.");
    }
  }

  return (
    <>
      <MinhaConta dados={dados} fazer={fazer} copiar={copiar} />

      <h2 className="mt-7 pl-1 text-[22px] font-bold">
        {tudoCerto ? "Tudo certo" : `${contas.emDia} de ${convidados.length} em dia`}
      </h2>
      <p className="mb-2.5 pl-1 text-[15px] text-suave">
        {evento.valorPorPessoa ? `${formatarReais(evento.valorPorPessoa)} por pessoa.` : "O total é dividido igual."}
      </p>
      <div className="grupo">
        {contas.convidados.map((c) => {
          const nome = nomeDe(dados, c.convidadoId);
          const organiza = convidados.find((p) => p.id === c.convidadoId)?.organiza;
          const detalhe = [
            c.compra && `Comprou ${formatarReais(c.compra)}`,
            c.pix && `Pix ${formatarReais(c.pix)}`,
          ].filter(Boolean);
          return (
            <div key={c.convidadoId} className="linha">
              <Avatar nome={nome} />
              <div className="min-w-0 flex-1 wrap-anywhere">
                {nome}
                <span className="block text-[15px] text-suave">{detalhe.join(", ") || "Nada ainda"}</span>
              </div>
              <span className={`whitespace-nowrap tabular-nums ${c.saldo < 0 ? "text-erro" : ""}`}>
                {c.saldo < 0
                  ? `Falta ${formatarReais(-c.saldo)}`
                  : c.saldo > 0
                    ? `Recebe ${formatarReais(c.saldo)}`
                    : "Em dia"}
              </span>
              {adm && !organiza && c.saldo < 0 && (
                <button
                  type="button"
                  className="botao-texto px-0"
                  onClick={() => {
                    const texto = `Oi, ${nome}! Falta ${formatarReais(-c.saldo)} do ${evento.nome}. ${linkDo(dados)}`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(texto.trim())}`, "_blank", "noopener,noreferrer");
                  }}
                >
                  Cobrar
                </button>
              )}
              {adm && !organiza && c.saldo > 0 && (
                <button
                  type="button"
                  className="botao-texto px-0"
                  onClick={() => fazer({ tipo: "acertar", convidadoId: c.convidadoId })}
                >
                  Devolvi
                </button>
              )}
            </div>
          );
        })}
      </div>

      <h2 className="mt-7 mb-2.5 pl-1 text-[22px] font-bold">Gastos</h2>
      <div className="grupo">
        <div className="linha justify-between font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatarReais(contas.totalCompras)}</span>
        </div>
        {gastos.toReversed().map((g) => (
          <div key={g.id} className="linha">
            <div className="min-w-0 flex-1 wrap-anywhere">
              {g.descricao}
              <span className="block text-[15px] text-suave">
                {nomeDe(dados, g.convidadoId)}
                {g.tipo === "devolucao" && " recebeu"}
              </span>
            </div>
            <span className="whitespace-nowrap tabular-nums">{formatarReais(g.valor)}</span>
            {podeApagarGasto(dados, g) && (
              <BotaoTirar
                rotulo={`Apagar ${g.descricao} de ${nomeDe(dados, g.convidadoId)}`}
                aoTocar={() => fazer({ tipo: "apagarGasto", gastoId: g.id })}
              />
            )}
          </div>
        ))}
      </div>
      {evento.valorPorPessoa !== null && (
        <p className="px-4 pt-2 text-[13px] text-suave">
          Combinado {formatarReais(contas.combinado)},{" "}
          {diferenca < 0
            ? `faltam ${formatarReais(-diferenca)} para cobrir`
            : diferenca > 0
              ? `sobram ${formatarReais(diferenca)}`
              : "bate certinho"}
          . No caixa: {formatarReais(contas.caixa)}.
        </p>
      )}

      <h2 className="mt-7 mb-2.5 pl-1 text-[22px] font-bold">Para o grupo</h2>
      <div className="grupo">
        <button
          type="button"
          className="linha text-link"
          onClick={() => copiar(textoConvite(dados, linkDo(dados)), "Convite copiado. Cole no grupo.")}
        >
          Copiar convite
        </button>
        <button type="button" className="linha text-link" onClick={() => setResumo(true)}>
          Criar resumo com prêmios
        </button>
      </div>
      {resumo && (
        <>
          <p className="grupo my-3 px-4 py-3.5 leading-[1.45] whitespace-pre-line">{textoResumo(dados)}</p>
          <button
            type="button"
            className="botao botao-principal w-full"
            onClick={() => copiar(textoResumo(dados), "Resumo copiado.")}
          >
            Copiar resumo
          </button>
        </>
      )}
    </>
  );
}

function MinhaConta({
  dados,
  fazer,
  copiar,
}: Pick<PropsAba, "dados" | "fazer"> & { copiar: (texto: string, aviso: string) => void }) {
  const eu = euSou(dados);
  if (!eu) return null;
  const saldo = contasDe(dados).convidados.find((c) => c.convidadoId === eu.id)?.saldo ?? 0;
  const { chavePix, modo } = dados.evento;
  const organizador = dados.convidados.find((c) => c.organiza)?.nome ?? "Quem organiza";
  const titulo =
    saldo < 0
      ? eu.organiza ? "Falta você pôr no caixa" : "Falta você acertar"
      : saldo > 0
        ? eu.organiza ? "Você tem a receber do caixa" : "Você tem a receber"
        : "Você está em dia";
  const acertar = () => fazer({ tipo: "acertar", convidadoId: eu.id });

  return (
    <div className="grupo grid gap-1 px-4 py-[18px]">
      <span>{titulo}</span>
      <strong className="text-[40px] leading-[1.15] tracking-tight tabular-nums">{formatarReais(Math.abs(saldo))}</strong>
      {saldo < 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          {eu.organiza ? (
            <button type="button" className="botao flex-1" onClick={acertar}>
              Já separei
            </button>
          ) : modo === "compra" ? (
            <span className="text-[15px] text-suave">Compre algo da lista e avise na conversa.</span>
          ) : (
            <>
              {chavePix ? (
                <button
                  type="button"
                  className="botao botao-principal flex-1"
                  onClick={() =>
                    copiar(
                      gerarCodigoPix({ chave: chavePix, nome: organizador, valor: -saldo }),
                      "Pix copiado. Cole no app do banco e confira o nome.",
                    )
                  }
                >
                  Copiar Pix
                </button>
              ) : (
                <span className="text-[15px] text-suave">{organizador} ainda não pôs a chave Pix.</span>
              )}
              <button type="button" className="botao flex-1" onClick={acertar}>
                Já mandei
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
