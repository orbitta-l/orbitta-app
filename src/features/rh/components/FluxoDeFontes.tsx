// Mostra de onde sai o que a IA gera: as fontes reais (cargos do RH, documentos,
// CBO, SFIA, catálogo) correm por linhas até o modelo que responde, com o nome
// dele. Três fases: antes de gerar (linhas paradas), gerando (pontos correndo,
// planeta orbitando o modelo) e pronto (linhas cheias).
// Animação só em transform/opacidade/SMIL; com "reduzir movimento", fica parada.

import { useEffect, useState, type ReactNode } from "react";
import { BookOpen, CheckCircle2, FileText, Landmark, Library, Sparkles, UserCog } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";
import type { FontesDaGeracao } from "../api";

export type FaseGeracao = "parado" | "gerando" | "pronto";

interface Grupo {
  chave: string;
  icone: typeof FileText;
  titulo: string;
  itens: string[];
  prioridade?: boolean;
}

function grupos(fontes: FontesDaGeracao): Grupo[] {
  const lista: Grupo[] = [];
  if (fontes.cargos_rh) {
    lista.push({ chave: "rh", icone: UserCog, titulo: "Cargos do RH", itens: fontes.cargos_rh, prioridade: true });
  }
  lista.push({ chave: "doc", icone: FileText, titulo: "Documentos da empresa", itens: fontes.documentos });
  lista.push({ chave: "cbo", icone: Landmark, titulo: "CBO", itens: fontes.cbo });
  lista.push({ chave: "sfia", icone: BookOpen, titulo: "SFIA", itens: fontes.sfia });
  if (fontes.catalogo) lista.push({ chave: "cat", icone: Library, titulo: "Catálogo base", itens: fontes.catalogo });
  return lista;
}

function useSegundos(ativo: boolean, recomecarEm?: string) {
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    if (!ativo) return;
    setSegundos(0);
    const id = window.setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [ativo, recomecarEm]);
  return segundos;
}

/** Nome curto do modelo: "gemini/gemini-3.8-flash" vira fornecedor e versão. */
function partesDoModelo(modelo: string) {
  const [fornecedor, ...resto] = modelo.split("/");
  return { fornecedor: fornecedor === "gemini" ? "Gemini" : fornecedor, versao: resto.join("/") || modelo };
}

function Linhas({ total, fase, reduzido }: { total: number; fase: FaseGeracao; reduzido: boolean }) {
  const altura = 100;
  const ys = Array.from({ length: total }, (_, i) => ((i + 0.5) / total) * altura);
  const caminho = (y: number) => `M 0 ${y} C 50 ${y}, 50 ${altura / 2}, 100 ${altura / 2}`;
  return (
    <svg viewBox={`0 0 100 ${altura}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
      {ys.map((y, i) => (
        <g key={i}>
          <path
            id={`fluxo-${i}`}
            d={caminho(y)}
            fill="none"
            vectorEffect="non-scaling-stroke"
            className={cn(
              "transition-opacity duration-500",
              fase === "pronto" ? "stroke-marca-cobre opacity-80" : "stroke-marca-nevoa opacity-40",
            )}
            strokeWidth={1.5}
            strokeDasharray={fase === "pronto" ? undefined : "3 5"}
          />
          {fase === "gerando" && !reduzido &&
            [0, 1].map((k) => (
              <circle key={k} r={1.6} className="fill-marca-cobre">
                <animateMotion dur="1.8s" begin={`${i * 0.25 + k * 0.9}s`} repeatCount="indefinite">
                  <mpath href={`#fluxo-${i}`} />
                </animateMotion>
              </circle>
            ))}
        </g>
      ))}
    </svg>
  );
}

function NoDoModelo({ modelo, fase }: { modelo: string; fase: FaseGeracao }) {
  const { fornecedor, versao } = partesDoModelo(modelo);
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="relative h-24 w-24">
        <span className="absolute inset-0 rounded-full border border-dashed border-marca-nevoa/40" aria-hidden="true" />
        {fase === "gerando" && (
          <span className="absolute inset-0 animate-orbitar motion-reduce:animate-none" aria-hidden="true">
            <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-marca-nevoa" />
          </span>
        )}
        <span
          className={cn(
            "absolute inset-4 flex items-center justify-center rounded-full bg-marca-cobre text-marca-preto",
            "shadow-[0_0_24px_rgba(224,159,125,0.45)]",
          )}
        >
          {fase === "pronto" ? (
            <CheckCircle2 className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Sparkles className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
          )}
        </span>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wider text-marca-nevoa">Modelo de IA</p>
        <p className="font-subtitulo text-lg text-white">{fornecedor}</p>
        <p className="font-mono text-xs text-marca-nevoa">{versao}</p>
      </div>
    </div>
  );
}

export interface EtapaVisivel {
  chave: string;
  rotulo: string;
  estado: "feita" | "atual" | "pendente";
}

/** Linha de etapas da geração: feitas, a atual (com o planeta orbitando) e as que faltam. */
function LinhaDeEtapas({ etapas }: { etapas: EtapaVisivel[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 border-b border-white/10 px-6 py-3 text-xs" aria-label="Etapas da geração">
      {etapas.map((e, i) => (
        <li key={e.chave} className="flex items-center gap-2">
          {i > 0 && <span className="h-px w-6 bg-white/20" aria-hidden="true" />}
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1",
              e.estado === "feita" && "border-marca-cobre/70 text-white",
              e.estado === "atual" && "border-white text-white",
              e.estado === "pendente" && "border-white/15 text-marca-nevoa",
            )}
            aria-current={e.estado === "atual" ? "step" : undefined}
          >
            {e.estado === "feita" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-marca-cobre" strokeWidth={1.5} aria-hidden="true" />
            ) : e.estado === "atual" ? (
              <span className="relative h-3.5 w-3.5" aria-hidden="true">
                <span className="absolute inset-0 rounded-full border border-dashed border-marca-nevoa/60" />
                <span className="absolute inset-0 animate-orbitar motion-reduce:animate-none">
                  <span className="absolute -top-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-marca-cobre" />
                </span>
              </span>
            ) : (
              <span className="h-3.5 w-3.5 rounded-full border border-white/25" aria-hidden="true" />
            )}
            {i + 1}. {e.rotulo}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function FluxoDeFontes({
  fontes,
  fase,
  modeloUsado,
  titulo,
  acao,
  etapas,
}: {
  fontes: FontesDaGeracao | undefined;
  fase: FaseGeracao;
  /** Modelo que de fato respondeu (depois de gerar); antes disso, o previsto. */
  modeloUsado?: string | null;
  titulo: string;
  acao?: ReactNode;
  /** Etapas da geração, cada uma num pedido curto à IA. */
  etapas?: EtapaVisivel[];
}) {
  const reduzido = useMovimentoReduzido();
  const atual = etapas?.find((e) => e.estado === "atual");
  // O contador recomeça a cada etapa: cada uma tem o próprio limite de tempo.
  const segundos = useSegundos(fase === "gerando", atual?.chave);
  const lista = fontes ? grupos(fontes) : [];
  const modelo = modeloUsado ?? fontes?.modelo ?? "gemini";

  const legenda =
    fase === "gerando"
      ? `${atual ? `Etapa: ${atual.rotulo.toLowerCase()}. ` : ""}A IA está lendo as fontes ao lado. ${segundos}s (cada etapa leva até 2 minutos).`
      : fase === "pronto"
        ? "Rascunho pronto. Cada item mostra a fonte de onde saiu; revise e aprove."
        : "É isto que a IA vai ler. Os cargos que o RH cadastrou têm prioridade: a IA só completa o que falta.";

  return (
    <section className="overflow-hidden rounded-2xl bg-marca-noite text-white" aria-live="polite">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
        <div>
          <h2 className="font-subtitulo text-lg">{titulo}</h2>
          <p className="mt-1 text-sm text-marca-nevoa">{legenda}</p>
        </div>
        {acao}
      </header>
      {etapas && etapas.length > 0 && <LinhaDeEtapas etapas={etapas} />}

      <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(80px,0.6fr)_auto] lg:items-stretch">
        <ul className="space-y-3">
          {lista.length === 0 && <li className="text-sm text-marca-nevoa">Carregando as fontes...</li>}
          {lista.map((g) => {
            const Icone = g.icone;
            return (
              <li
                key={g.chave}
                className={cn(
                  "rounded-xl border px-4 py-3",
                  g.prioridade ? "border-marca-cobre/70 bg-white/[0.06]" : "border-white/10 bg-white/[0.03]",
                )}
              >
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Icone className="h-4 w-4 shrink-0 text-marca-cobre" strokeWidth={1.5} aria-hidden="true" />
                  {g.titulo}
                  <span className="text-marca-nevoa">· {g.itens.length}</span>
                  {g.prioridade && (
                    <span className="ml-auto rounded-full border border-marca-cobre/70 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">
                      prioridade
                    </span>
                  )}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-marca-nevoa">
                  {g.itens.length ? g.itens.slice(0, 4).join(" · ") + (g.itens.length > 4 ? ` e mais ${g.itens.length - 4}` : "") : "Nada cadastrado"}
                </p>
              </li>
            );
          })}
        </ul>

        <div className="hidden min-h-[160px] lg:block">
          {lista.length > 0 && <Linhas total={lista.length} fase={fase} reduzido={reduzido} />}
        </div>

        <div className="flex items-center justify-center">
          <NoDoModelo modelo={modelo} fase={fase} />
        </div>
      </div>
    </section>
  );
}

/** Selo pequeno com o modelo que gerou um rascunho, para ficar junto do resultado. */
export function SeloDoModelo({ modelo }: { modelo: string | null }) {
  if (!modelo) return null;
  const { fornecedor, versao } = partesDoModelo(modelo);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
      <Sparkles className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} aria-hidden="true" />
      Gerado por {fornecedor} <span className="font-mono">{versao}</span>
    </span>
  );
}
