// Cartão de gráfico do Desempenho com a barra de opções: alternar gráfico e
// tabela, exportar CSV e tela cheia. Cores e regras de identidade-visual.md:
// série 1 azul #1B59CD, série 2 cobre #D87D4B; legenda visível com 2 séries.

import { type ReactNode, useRef, useState } from "react";
import { Download, Maximize2, Table2, ChartColumn, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { paraCsv } from "../desempenho";

export const COR_SERIE = { 1: "#1B59CD", 2: "#D87D4B" } as const;

export interface ColunaCsv {
  chave: string;
  rotulo: string;
}

function baixar(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([`﻿${conteudo}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nome}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function CartaoDoGrafico({
  titulo,
  descricao,
  icone: Icone,
  linhas,
  colunas,
  arquivo,
  children,
  className,
  preencher = false,
}: {
  titulo: string;
  descricao?: string;
  icone?: LucideIcon;
  linhas: Record<string, unknown>[];
  colunas: ColunaCsv[];
  arquivo: string;
  children: ReactNode;
  className?: string;
  /** Ocupa a altura toda da célula da grade; o conteúdo estica junto. */
  preencher?: boolean;
}) {
  const [tabela, setTabela] = useState(false);
  const caixa = useRef<HTMLElement>(null);

  return (
    <section ref={caixa} aria-label={titulo} className={cn("min-w-0 rounded-2xl border bg-card p-4 sm:p-6", preencher && "flex h-full flex-col", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 font-subtitulo text-lg">
            {Icone && <Icone className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />}
            {titulo}
          </h3>
          {descricao && <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>}
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" aria-label={tabela ? "Ver gráfico" : "Ver tabela"} title={tabela ? "Ver gráfico" : "Ver tabela"} onClick={() => setTabela((t) => !t)}>
            {tabela ? <ChartColumn className="h-4 w-4" strokeWidth={1.5} /> : <Table2 className="h-4 w-4" strokeWidth={1.5} />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Exportar CSV" title="Exportar CSV" disabled={!linhas.length} onClick={() => baixar(arquivo, paraCsv(linhas, colunas))}>
            <Download className="h-4 w-4" strokeWidth={1.5} />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Tela cheia" title="Tela cheia" onClick={() => void caixa.current?.requestFullscreen?.()}>
            <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>
      </div>
      <div className={cn("mt-4", preencher && "flex flex-1 flex-col")}>
        {tabela ? (
          linhas.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{titulo}</caption>
                <thead className="text-xs text-muted-foreground">
                  <tr>{colunas.map((c) => <th key={c.chave} scope="col" className="py-2 pr-4 font-medium">{c.rotulo}</th>)}</tr>
                </thead>
                <tbody className="divide-y">
                  {linhas.map((l, i) => (
                    <tr key={i}>{colunas.map((c) => <td key={c.chave} className="py-2 pr-4">{String(l[c.chave] ?? "")}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Sem dados neste filtro.</p>
          )
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export interface BarraHorizontal {
  chave: string;
  rotulo: string;
  valor: number;
  valor2?: number;
  sufixo?: string;
}

/** Barras horizontais simples (HTML), com 1 ou 2 séries, legenda e dica. */
export function BarrasHorizontais({
  barras,
  maximo,
  series,
  formatar = (n) => n.toLocaleString("pt-BR"),
  aoClicar,
  selecionada,
  vazio,
  limite,
}: {
  barras: BarraHorizontal[];
  maximo: number;
  series: { nome: string; serie: 1 | 2 }[];
  formatar?: (n: number) => string;
  aoClicar?: (chave: string) => void;
  selecionada?: string | null;
  vazio: string;
  /** Mostra só as primeiras, com um botão para ver todas. */
  limite?: number;
}) {
  const [todas, setTodas] = useState(false);
  if (!barras.length) return <p className="py-6 text-center text-sm text-muted-foreground">{vazio}</p>;
  const largura = (v: number) => `${Math.max(0, Math.min(100, (v / (maximo || 1)) * 100))}%`;
  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Legenda">
          {series.map((s) => (
            <li key={s.nome} className="flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm" style={{ background: COR_SERIE[s.serie] }} aria-hidden="true" />
              {s.nome}
            </li>
          ))}
        </ul>
      )}
      <ul className="space-y-3">
        {(limite && !todas ? barras.slice(0, limite) : barras).map((b) => {
          const dica = `${b.rotulo}: ${series[0].nome} ${formatar(b.valor)}${b.valor2 !== undefined && series[1] ? `, ${series[1].nome} ${formatar(b.valor2)}` : ""}`;
          const conteudo = (
            <>
              <span className="flex justify-between gap-3 text-sm">
                <span className="truncate">{b.rotulo}</span>
                <span className="shrink-0 text-muted-foreground">
                  {formatar(b.valor)}
                  {b.valor2 !== undefined ? ` de ${formatar(b.valor2)}` : ""}
                  {b.sufixo ? ` · ${b.sufixo}` : ""}
                </span>
              </span>
              <span className="mt-1 block space-y-0.5" aria-hidden="true">
                <span className="block h-2.5 rounded-full bg-muted">
                  <span className="block h-2.5 rounded-full" style={{ width: largura(b.valor), background: COR_SERIE[1] }} />
                </span>
                {b.valor2 !== undefined && (
                  <span className="block h-2.5 rounded-full bg-muted">
                    <span className="block h-2.5 rounded-full" style={{ width: largura(b.valor2), background: COR_SERIE[2] }} />
                  </span>
                )}
              </span>
            </>
          );
          return (
            <li key={b.chave} title={dica}>
              {aoClicar ? (
                <button
                  type="button"
                  onClick={() => aoClicar(b.chave)}
                  aria-label={dica}
                  aria-pressed={selecionada === b.chave}
                  className={cn("block w-full rounded-lg p-1.5 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-marca-cobre", selecionada === b.chave && "bg-muted")}
                >
                  {conteudo}
                </button>
              ) : (
                <div className="p-1.5">{conteudo}</div>
              )}
            </li>
          );
        })}
      </ul>
      {limite !== undefined && barras.length > limite && (
        <button
          type="button"
          onClick={() => setTodas((t) => !t)}
          aria-expanded={todas}
          className="mt-4 rounded-lg px-2 py-1 text-sm font-medium text-primary outline-none hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-marca-cobre"
        >
          {todas ? `Mostrar só as ${limite} primeiras` : `Mostrar todas (${barras.length})`}
        </button>
      )}
    </div>
  );
}
