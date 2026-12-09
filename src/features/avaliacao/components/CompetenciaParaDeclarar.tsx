// Uma competência da autoavaliação técnica: as quatro frases da régua, do
// começo à referência, mais "não conheço" e "quero aprender". O liderado não vê
// os códigos de nível (M1 a M4): só as frases, com um rótulo curto.

import { Bookmark, BookmarkCheck, CircleSlash, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CompetenciaAutoavaliada, Nivel } from "../api";

const NIVEIS: Nivel[] = ["M1", "M2", "M3", "M4"];

const ROTULO_DO_NIVEL: Record<Nivel, string> = {
  M1: "Começando",
  M2: "No dia a dia",
  M3: "Em casos difíceis",
  M4: "Referência",
};

/** undefined = ainda sem resposta; null = "não conheço". */
export type Resposta = Nivel | null | undefined;

export function CompetenciaParaDeclarar({
  competencia,
  contexto,
  resposta,
  obrigatoria,
  queroAprender,
  podeQuererMais,
  aoResponder,
  aoAlternarQueroAprender,
}: {
  competencia: CompetenciaAutoavaliada;
  /** Especialização ou categoria, mostrada ao lado do nome. */
  contexto?: string | null;
  resposta: Resposta;
  obrigatoria: boolean;
  queroAprender: boolean;
  podeQuererMais: boolean;
  aoResponder: (r: Resposta) => void;
  aoAlternarQueroAprender: () => void;
}) {
  const idTitulo = `competencia-${competencia.id}`;
  const respondida = resposta !== undefined;
  return (
    <section
      aria-labelledby={idTitulo}
      className={cn("rounded-2xl border bg-card p-4 transition-colors sm:p-5", respondida ? "border-primary/30" : obrigatoria && "border-dashed")}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={idTitulo} className="font-semibold text-foreground">
            {competencia.nome}
            {contexto && <span className="ml-2 text-xs font-normal text-muted-foreground">{contexto}</span>}
          </h3>
          {competencia.descricao && <p className="mt-1 text-sm text-muted-foreground">{competencia.descricao}</p>}
        </div>
        <button
          type="button"
          aria-pressed={queroAprender}
          disabled={!queroAprender && !podeQuererMais}
          onClick={aoAlternarQueroAprender}
          title={!queroAprender && !podeQuererMais ? "Você já escolheu 10 temas para aprender" : undefined}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
            queroAprender ? "border-marca-cobre bg-marca-cobre text-marca-preto" : "hover:border-primary/50 disabled:opacity-40",
          )}
        >
          {queroAprender ? (
            <BookmarkCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Bookmark className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          )}
          Quero aprender
        </button>
      </div>

      <div role="radiogroup" aria-labelledby={idTitulo} className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {NIVEIS.map((nivel) => {
          const marcado = resposta === nivel;
          return (
            <button
              key={nivel}
              type="button"
              role="radio"
              aria-checked={marcado}
              onClick={() => aoResponder(nivel)}
              className={cn(
                "flex flex-col rounded-xl border p-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
                marcado ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50 hover:bg-primary/5",
              )}
            >
              <span className={cn("text-xs font-medium", marcado ? "text-marca-nevoa" : "text-primary")}>{ROTULO_DO_NIVEL[nivel]}</span>
              <span className="mt-1 leading-snug">{competencia.regua[nivel]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          role="radio"
          aria-checked={resposta === null}
          onClick={() => aoResponder(null)}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre",
            resposta === null ? "border-primary bg-primary text-primary-foreground" : "border-dashed hover:border-primary/50",
          )}
        >
          <CircleSlash className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Ainda não conheço
        </button>
        {!obrigatoria && respondida && (
          <button
            type="button"
            onClick={() => aoResponder(undefined)}
            className="inline-flex items-center gap-1 rounded text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-marca-cobre"
          >
            <Undo2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            Tirar resposta
          </button>
        )}
      </div>
    </section>
  );
}
