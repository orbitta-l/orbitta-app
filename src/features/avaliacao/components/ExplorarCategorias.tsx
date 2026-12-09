// Outras áreas da autoavaliação técnica: o liderado escolhe uma categoria do
// catálogo, depois uma especialização, e declara as competências que conhece.
// Pode trocar de categoria quantas vezes quiser; as respostas ficam guardadas.

import { useState } from "react";
import { BrainCircuit, Cloud, Code2, Globe, Orbit, PenTool, ShieldCheck, Smartphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CategoriaDoCatalogo } from "../api";
import { CompetenciaParaDeclarar, type Resposta } from "./CompetenciaParaDeclarar";

const ICONES: [RegExp, LucideIcon][] = [
  [/web/, Globe],
  [/mobile/, Smartphone],
  [/dados|ia\b|intelig/, BrainCircuit],
  [/cloud|devops|nuvem/, Cloud],
  [/seguran/, ShieldCheck],
  [/ux|ui|design/, PenTool],
  [/engenharia|software/, Code2],
];

function iconeDa(nome: string): LucideIcon {
  const simples = nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return ICONES.find(([padrao]) => padrao.test(simples))?.[1] ?? Orbit;
}

export function ExplorarCategorias({
  categorias,
  respostas,
  queroAprender,
  doCargo,
  podeQuererMais,
  aoResponder,
  aoAlternarQueroAprender,
}: {
  categorias: CategoriaDoCatalogo[];
  respostas: Record<string, Resposta>;
  queroAprender: Set<string>;
  doCargo: Set<string>;
  podeQuererMais: boolean;
  aoResponder: (id: string, r: Resposta) => void;
  aoAlternarQueroAprender: (id: string) => void;
}) {
  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const [especializacaoId, setEspecializacaoId] = useState<string | null>(null);

  const categoria = categorias.find((c) => c.id === categoriaId) ?? null;
  const especializacao = categoria?.especializacoes.find((e) => e.id === especializacaoId) ?? categoria?.especializacoes[0] ?? null;
  const respondidasEm = (ids: string[]) => ids.filter((id) => respostas[id] !== undefined).length;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {categorias.map((c) => {
          const Icone = iconeDa(c.nome);
          const ids = c.especializacoes.flatMap((e) => e.competencias.map((x) => x.id));
          const feitas = respondidasEm(ids);
          const aberta = c.id === categoriaId;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={aberta}
              onClick={() => {
                setCategoriaId(aberta ? null : c.id);
                setEspecializacaoId(null);
              }}
              className={cn(
                "flex items-start gap-3 rounded-2xl border p-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
                aberta ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50 hover:bg-primary/5",
              )}
            >
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border",
                  aberta ? "border-marca-cobre" : "border-primary/30",
                )}
                aria-hidden="true"
              >
                <Icone className={cn("h-5 w-5", aberta ? "text-white" : "text-primary")} strokeWidth={1.5} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug">{c.nome}</span>
                <span className={cn("mt-1 block text-xs", aberta ? "text-marca-nevoa" : "text-muted-foreground")}>
                  {feitas ? `${feitas} de ${ids.length} respondidas` : `${ids.length} competências`}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {categoria && especializacao && (
        <div className="mt-6 rounded-2xl bg-secondary/40 p-4 animate-surgir motion-reduce:animate-none sm:p-6">
          {categoria.descricao && <p className="text-sm text-muted-foreground">{categoria.descricao}</p>}
          <div role="tablist" aria-label={`Especializações de ${categoria.nome}`} className="mt-3 flex flex-wrap gap-2">
            {categoria.especializacoes.map((e) => {
              const ativa = e.id === especializacao.id;
              const feitas = respondidasEm(e.competencias.map((x) => x.id));
              return (
                <button
                  key={e.id}
                  type="button"
                  role="tab"
                  aria-selected={ativa}
                  onClick={() => setEspecializacaoId(e.id)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
                    ativa ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
                  )}
                >
                  {e.nome}
                  {feitas > 0 && <span className={cn("ml-2 text-xs", ativa ? "text-marca-nevoa" : "text-muted-foreground")}>{feitas}/{e.competencias.length}</span>}
                </button>
              );
            })}
          </div>
          {especializacao.descricao && <p className="mt-3 text-sm text-muted-foreground">{especializacao.descricao}</p>}

          <div role="tabpanel" className="mt-4 space-y-3">
            {especializacao.competencias.map((c) => (
              <CompetenciaParaDeclarar
                key={c.id}
                competencia={c}
                contexto={doCargo.has(c.id) ? "Do seu cargo" : null}
                resposta={respostas[c.id]}
                obrigatoria={doCargo.has(c.id)}
                queroAprender={queroAprender.has(c.id)}
                podeQuererMais={podeQuererMais}
                aoResponder={(r) => aoResponder(c.id, r)}
                aoAlternarQueroAprender={() => aoAlternarQueroAprender(c.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
