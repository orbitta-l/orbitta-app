// Competências de um liderado na ficha do líder: filtros (tipo, origem,
// categoria, especialização e competências), o radar do comprovado contra o
// declarado, uma leitura rápida em frases e a lista detalhada, que também é a
// tabela do radar. A dificuldade nunca reduz nível; declarar nunca sobe.

import { useMemo, useState } from "react";
import { ChevronDown, ClipboardCheck, ExternalLink, FileText, Flag, ListFilter, MessageSquareQuote, Route, Sparkles, SquareKanban, Telescope } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Evidencia } from "../api";
import { filtrarCompetencias, nivelEmNumero, opcoesDeFiltro, type CompetenciaDaPessoa, type Nivel } from "../painel";
import { FiltroSegmentado, FiltroSelecao, LinhaDeFiltros, RadarDeNiveis } from "./GraficosFiltraveis";

const ROTULO_DECLARADO: Record<Nivel, string> = { M1: "começando", M2: "no dia a dia", M3: "em casos difíceis", M4: "referência" };
const ROTULO_SITUACAO = { demonstrada: "Comprovada", em_formacao: "Em formação", nao_observada: "Sem situação ainda" } as const;
const MAX_EIXOS = 16;

const ORIGEM: Record<string, { rotulo: string; icone: typeof FileText }> = {
  card: { rotulo: "Card do quadro", icone: SquareKanban },
  etapa: { rotulo: "Etapa da trilha comprovada", icone: Route },
  autoavaliacao: { rotulo: "Autoavaliação", icone: MessageSquareQuote },
  avaliacao_comportamental: { rotulo: "Avaliação do líder", icone: ClipboardCheck },
};

type Origem = "todas" | "cargo" | "fora";
type Tipo = "tecnica" | "comportamental";

export function LinhaEvidencia({ e }: { e: Evidencia }) {
  const origem = ORIGEM[e.tipo] ?? { rotulo: e.tipo, icone: FileText };
  const Icone = origem.icone;
  return (
    <li className="flex items-start gap-3 py-2 text-sm">
      <Icone className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p>{e.descricao}{e.nivel && <span className="text-muted-foreground"> · {e.nivel}</span>}</p>
        <p className="text-xs text-muted-foreground">
          {origem.rotulo} · {new Date(e.criado_em).toLocaleDateString("pt-BR")}
        </p>
      </div>
      {e.url_origem && (
        <a href={e.url_origem} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline">
          Abrir <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

/** Quatro casas: cheias até o nível. Tracejada = declarado. */
function Casas({ nivel, tracejada }: { nivel: Nivel | null; tracejada?: boolean }) {
  const n = nivelEmNumero(nivel);
  return (
    <span className="flex gap-1" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={cn(
            "h-2 w-5 rounded-full",
            i <= n ? (tracejada ? "border border-dashed border-[#D87D4B] bg-[#D87D4B]/25" : "bg-[#1B59CD]") : "bg-secondary",
          )}
        />
      ))}
    </span>
  );
}

function LinhaCompetencia({ c, evidencias }: { c: CompetenciaDaPessoa; evidencias: Evidencia[] }) {
  const [aberta, setAberta] = useState(false);
  const daCompetencia = evidencias.filter((e) => c.evidencias.includes(e.id));
  const contexto = [c.categoria, c.especializacao].filter(Boolean).join(" · ");
  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        aria-expanded={aberta}
        onClick={() => setAberta(!aberta)}
        className="grid w-full grid-cols-1 items-center gap-2 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2 font-medium">
            {c.nome}
            {c.doCargo && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-normal text-primary-foreground">do cargo</span>}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{contexto || "Sem categoria"}</span>
        </span>
        <span className="flex items-center gap-2 text-xs">
          <Casas nivel={c.comprovado} />
          <span>
            <span className="text-muted-foreground">Comprovado </span>
            {c.comprovado ?? ROTULO_SITUACAO[c.situacao].toLowerCase()}
          </span>
        </span>
        <span className="flex items-center gap-2 text-xs">
          {c.tipo === "tecnica" ? (
            <>
              <Casas nivel={c.declarado} tracejada />
              <span>
                <span className="text-muted-foreground">Declarado </span>
                {c.declarado ? `${c.declarado}, ${ROTULO_DECLARADO[c.declarado]}` : "não declarou"}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Avaliada por você</span>
          )}
        </span>
        <span className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          {daCompetencia.length} evidência{daCompetencia.length === 1 ? "" : "s"}
          <ChevronDown className={cn("h-4 w-4 transition-transform motion-reduce:transition-none", aberta && "rotate-180")} strokeWidth={1.5} aria-hidden="true" />
        </span>
      </button>
      {aberta && (
        <ul className="mb-3 divide-y rounded-xl bg-secondary/40 px-4">
          {daCompetencia.length ? (
            daCompetencia.map((e) => <LinhaEvidencia key={e.id} e={e} />)
          ) : (
            <li className="py-3 text-sm text-muted-foreground">O trabalho ainda não ofereceu situação para esta competência.</li>
          )}
        </ul>
      )}
    </li>
  );
}

const nomes = (lista: CompetenciaDaPessoa[], comNivel?: (c: CompetenciaDaPessoa) => string) =>
  lista.map((c) => (comNivel ? `${c.nome} (${comNivel(c)})` : c.nome)).join(", ");

/** Frases curtas que dizem o que o radar mostra e o que fazer com isso. */
function LeituraRapida({ competencias, tipo }: { competencias: CompetenciaDaPessoa[]; tipo: Tipo }) {
  const comprovadas = competencias.filter((c) => c.comprovado).sort((a, b) => nivelEmNumero(b.comprovado) - nivelEmNumero(a.comprovado));
  const acimaDoComprovado = competencias.filter((c) => nivelEmNumero(c.declarado) > nivelEmNumero(c.comprovado));
  const semSituacao = competencias.filter((c) => c.doCargo && c.situacao === "nao_observada");
  const foraDoCargo = competencias.filter((c) => !c.doCargo && (c.comprovado || c.declarado));

  const itens = [
    comprovadas.length && {
      icone: Sparkles,
      titulo: `${comprovadas.length} ${comprovadas.length === 1 ? "comprovada" : "comprovadas"}`,
      texto: `Mais fortes: ${nomes(comprovadas.slice(0, 3), (c) => c.comprovado!)}.`,
    },
    tipo === "tecnica" && acimaDoComprovado.length && {
      icone: Telescope,
      titulo: "Declarou mais do que já comprovou",
      texto: `${nomes(acimaDoComprovado.slice(0, 4))}. Cards que usem essas competências confirmam o nível.`,
    },
    semSituacao.length && {
      icone: Flag,
      titulo: "Do cargo, ainda sem situação",
      texto: `${nomes(semSituacao.slice(0, 4))}. Não pesa contra; vale planejar uma oportunidade.`,
    },
    tipo === "tecnica" && foraDoCargo.length && {
      icone: Route,
      titulo: "Fora do cargo",
      texto: `${nomes(foraDoCargo.slice(0, 4))}. Talento a aproveitar no time.`,
    },
  ].filter(Boolean) as { icone: typeof Sparkles; titulo: string; texto: string }[];

  return (
    <aside className="rounded-2xl bg-secondary/40 p-5">
      <h3 className="font-subtitulo text-lg text-foreground">Leitura rápida</h3>
      {itens.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Ainda sem dados neste filtro. Os cards sincronizados e a autoavaliação preenchem o radar.</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {itens.map((i) => (
            <li key={i.titulo} className="flex gap-3">
              <i.icone className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-foreground">{i.titulo}</p>
                <p className="text-sm text-muted-foreground">{i.texto}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

function EscolherCompetencias({
  disponiveis,
  escolhidas,
  aoMudar,
}: {
  disponiveis: CompetenciaDaPessoa[];
  escolhidas: Set<string>;
  aoMudar: (s: Set<string>) => void;
}) {
  const ativas = [...escolhidas].filter((id) => disponiveis.some((c) => c.competenciaId === id)).length;
  const alternar = (id: string) => {
    const novo = new Set(escolhidas);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    aoMudar(novo);
  };
  return (
    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
      Competências
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex h-9 min-w-[10rem] items-center justify-between gap-2 rounded-lg border bg-card px-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
          >
            <span className="flex items-center gap-2">
              <ListFilter className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
              {ativas ? `${ativas} escolhida${ativas === 1 ? "" : "s"}` : "Todas"}
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 p-2">
          <div className="max-h-72 overflow-y-auto">
            {disponiveis.map((c) => (
              <label key={c.competenciaId} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-secondary/60">
                <Checkbox checked={escolhidas.has(c.competenciaId)} onCheckedChange={() => alternar(c.competenciaId)} />
                <span className="truncate">{c.nome}</span>
              </label>
            ))}
          </div>
          {ativas > 0 && (
            <button type="button" onClick={() => aoMudar(new Set())} className="mt-2 w-full rounded-md px-2 py-1.5 text-left text-xs text-primary hover:bg-primary/5">
              Mostrar todas
            </button>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Categoria inicial: com muitas técnicas, a categoria mais presente no cargo, para o radar não lotar. */
function categoriaInicial(competencias: CompetenciaDaPessoa[]): string {
  const tecnicas = competencias.filter((c) => c.tipo === "tecnica");
  if (tecnicas.length <= 12) return "";
  const contagem = new Map<string, number>();
  for (const c of tecnicas.filter((x) => x.doCargo && x.categoria)) contagem.set(c.categoria!, (contagem.get(c.categoria!) ?? 0) + 1);
  return [...contagem].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

export function CompetenciasDaFicha({ competencias, evidencias }: { competencias: CompetenciaDaPessoa[]; evidencias: Evidencia[] }) {
  const [tipo, setTipo] = useState<Tipo>("tecnica");
  const [origem, setOrigem] = useState<Origem>("todas");
  const [categoria, setCategoria] = useState(() => categoriaInicial(competencias));
  const [especializacao, setEspecializacao] = useState("");
  const [escolhidas, setEscolhidas] = useState<Set<string>>(new Set());

  const base = useMemo(
    () => competencias.filter((c) => origem === "todas" || (origem === "cargo" ? c.doCargo : !c.doCargo)),
    [competencias, origem],
  );
  const opcoes = opcoesDeFiltro(base, { tipo, categoria });
  const disponiveis = filtrarCompetencias(base, { tipo, categoria, especializacao });
  const filtradas = filtrarCompetencias(disponiveis, { competencias: escolhidas });
  const limpar = () => {
    setOrigem("todas");
    setCategoria("");
    setEspecializacao("");
    setEscolhidas(new Set());
  };
  const temFiltro = origem !== "todas" || categoria || especializacao || escolhidas.size > 0;

  const series =
    tipo === "tecnica"
      ? [
          { chave: "comprovado", nome: "Comprovado (trabalho e avaliação)", serie: 1 as const },
          { chave: "declarado", nome: "Declarado na autoavaliação", serie: 2 as const, tracejada: true },
        ]
      : [{ chave: "comprovado", nome: "Observado na sua avaliação", serie: 1 as const }];

  return (
    <div>
      <LinhaDeFiltros aoLimpar={temFiltro ? limpar : undefined}>
        <FiltroSegmentado<Tipo>
          rotulo="Tipo"
          valor={tipo}
          opcoes={[
            { valor: "tecnica", rotulo: "Técnicas" },
            { valor: "comportamental", rotulo: "Comportamentais" },
          ]}
          aoMudar={(v) => {
            setTipo(v);
            setCategoria("");
            setEspecializacao("");
            setEscolhidas(new Set());
          }}
        />
        <FiltroSegmentado<Origem>
          rotulo="Origem"
          valor={origem}
          opcoes={[
            { valor: "todas", rotulo: "Todas" },
            { valor: "cargo", rotulo: "Do cargo" },
            { valor: "fora", rotulo: "Fora do cargo" },
          ]}
          aoMudar={setOrigem}
        />
        <FiltroSelecao
          rotulo="Categoria"
          valor={categoria}
          opcoes={opcoes.categorias.map((v) => ({ valor: v, rotulo: v }))}
          aoMudar={(v) => {
            setCategoria(v);
            setEspecializacao("");
            setEscolhidas(new Set());
          }}
        />
        <FiltroSelecao
          rotulo="Especialização"
          valor={especializacao}
          opcoes={opcoes.especializacoes.map((v) => ({ valor: v, rotulo: v }))}
          aoMudar={(v) => {
            setEspecializacao(v);
            setEscolhidas(new Set());
          }}
          desabilitado={!categoria || opcoes.especializacoes.length === 0}
        />
        <EscolherCompetencias disponiveis={disponiveis} escolhidas={escolhidas} aoMudar={setEscolhidas} />
      </LinhaDeFiltros>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded-2xl border bg-card p-4">
          {filtradas.length >= 3 && filtradas.length <= MAX_EIXOS ? (
            <RadarDeNiveis
              eixos={filtradas.map((c) => ({ rotulo: c.nome, comprovado: nivelEmNumero(c.comprovado), declarado: nivelEmNumero(c.declarado) }))}
              series={series}
            />
          ) : (
            <div className="flex h-[22rem] flex-col items-center justify-center gap-2 px-6 text-center">
              <Telescope className="h-8 w-8 text-primary" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-sm text-foreground">
                {filtradas.length === 0
                  ? "Nenhuma competência neste filtro."
                  : filtradas.length < 3
                    ? "O radar precisa de 3 competências ou mais."
                    : `São ${filtradas.length} competências: escolha uma categoria para o radar ficar legível.`}
              </p>
              {filtradas.length > 0 && <p className="text-xs text-muted-foreground">Os níveis estão na lista abaixo.</p>}
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Anéis de M1 a M4. O centro é "nada comprovado ainda", nunca nota baixa.</p>
        </div>
        <LeituraRapida competencias={filtradas} tipo={tipo} />
      </div>

      <div className="mt-6">
        <h3 className="font-subtitulo text-lg text-foreground">Detalhe por competência</h3>
        <p className="text-xs text-muted-foreground">Toque numa competência para ver as evidências e a origem de cada uma.</p>
        {filtradas.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma competência neste filtro.</p>
        ) : (
          <ul className="mt-2">
            {filtradas.map((c) => <LinhaCompetencia key={c.competenciaId} c={c} evidencias={evidencias} />)}
          </ul>
        )}
      </div>
    </div>
  );
}
