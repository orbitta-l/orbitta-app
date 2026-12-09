// Gráficos do Início do liderado (docs/identidade-visual.md, Gráficos): só
// conquistas e evolução, sem nível nem porcentagem (regra 11). Série 1 azul,
// série 2 cobre; legenda com 2 séries; dica ao passar o mouse; tabela e CSV no
// cartão. Texto sempre nas cores de texto, nunca na cor da série.

import { type ReactNode, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ExternalLink, type LucideIcon, Sparkles, TrendingDown, Waypoints } from "lucide-react";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";
import { FRASES_DIFICULDADE } from "@/features/cards/cards";
import { BarrasHorizontais, CartaoDoGrafico, COR_SERIE } from "@/features/desempenho/components/CartaoDoGrafico";
import type { AreaQueBrilha, MesDoRitmo, PontoDeDificuldade, SerieDeDificuldade } from "../graficosDoLiderado";
import { FiltroSelecao } from "./GraficosFiltraveis";
import { LinhaEvidencia } from "./CompetenciasDaFicha";
import { paletaGrafico } from "../estado";
import { useTemaEscuro } from "@/shared/ui/useTemaEscuro";

/** Grade e textos dos eixos no tema em uso (paletaGrafico, docs/identidade-visual.md). */
function useEixos() {
  const { grade, textoSuave } = paletaGrafico("ativo", useTemaEscuro());
  return { GRADE: grade, TEXTO_SUAVE: textoSuave, EIXO: { fontSize: 12, fill: textoSuave } };
}

const ROTULO_CURTO: Record<number, string> = { 1: "Tranquilo", 2: "Relembrei", 3: "Pesquisei", 4: "Puxado", 5: "Travei" };

function Legenda({ itens }: { itens: { nome: string; cor: string; tracejada?: boolean }[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Legenda">
      {itens.map((i) => (
        <li key={i.nome} className="flex items-center gap-1.5">
          <svg width="16" height="6" aria-hidden="true">
            <line x1="0" y1="3" x2="16" y2="3" stroke={i.cor} strokeWidth="2" strokeDasharray={i.tracejada ? "3 2" : undefined} />
          </svg>
          {i.nome}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------- ritmo

function DicaDoRitmo({ active, payload }: { active?: boolean; payload?: { payload: MesDoRitmo }[] }) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  return (
    <div className="rounded-xl border bg-card px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium text-foreground">{m.rotulo}</p>
      <p className="flex items-center gap-2">
        <span className="h-0.5 w-3 rounded-full" style={{ background: COR_SERIE[1] }} aria-hidden="true" />
        <span className="font-semibold text-foreground">{m.evidencias}</span>
        <span className="text-muted-foreground">evidências do trabalho</span>
      </p>
      <p className="flex items-center gap-2">
        <span className="h-0.5 w-3 rounded-full" style={{ background: COR_SERIE[2] }} aria-hidden="true" />
        <span className="font-semibold text-foreground">{m.etapas}</span>
        <span className="text-muted-foreground">etapas comprovadas</span>
      </p>
    </div>
  );
}

/** Estado vazio compacto: ícone de linha e uma frase, no meio do cartão. */
function Vazio({ icone: Icone, children }: { icone: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
      <Icone className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
      <p className="max-w-xs text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

export function RitmoDeConquistas({ meses }: { meses: MesDoRitmo[] }) {
  const { GRADE, EIXO } = useEixos();
  const reduzido = useMovimentoReduzido();
  const vazio = meses.every((m) => m.evidencias === 0 && m.etapas === 0);
  return (
    <CartaoDoGrafico
      titulo="Ritmo de conquistas"
      descricao="Por mês: evidências que o seu trabalho gerou e etapas da trilha comprovadas."
      icone={Sparkles}
      linhas={meses.map((m) => ({ mes: m.rotulo, evidencias: m.evidencias, etapas: m.etapas }))}
      colunas={[
        { chave: "mes", rotulo: "Mês" },
        { chave: "evidencias", rotulo: "Evidências do trabalho" },
        { chave: "etapas", rotulo: "Etapas comprovadas" },
      ]}
      arquivo="ritmo-de-conquistas"
      preencher
    >
      {vazio ? (
        <Vazio icone={Sparkles}>Registre os seus cards em Meus cards: cada registro vira evidência e aparece aqui.</Vazio>
      ) : (
        <>
          <Legenda itens={[{ nome: "Evidências do trabalho", cor: COR_SERIE[1] }, { nome: "Etapas comprovadas", cor: COR_SERIE[2], tracejada: true }]} />
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={meses} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRADE} strokeDasharray="2 4" />
                <XAxis dataKey="rotulo" tickLine={false} axisLine={{ stroke: GRADE }} tick={EIXO} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={EIXO} />
                <Tooltip content={<DicaDoRitmo />} cursor={{ stroke: GRADE }} />
                <Line type="monotone" dataKey="evidencias" name="Evidências do trabalho" stroke={COR_SERIE[1]} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={!reduzido} animationDuration={300} />
                <Line type="monotone" dataKey="etapas" name="Etapas comprovadas" stroke={COR_SERIE[2]} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={!reduzido} animationDuration={300} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </CartaoDoGrafico>
  );
}

// ---------------------------------------------------------------- dificuldade

function DicaDaDificuldade({ active, payload }: { active?: boolean; payload?: { payload: PontoDeDificuldade }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="max-w-[16rem] rounded-xl border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">{p.chave} · {p.rotulo}</p>
      <p className="mt-1 text-foreground">
        <span className="font-semibold">{p.dificuldade}</span>{" "}
        <span className="text-muted-foreground">{FRASES_DIFICULDADE[p.dificuldade as 1 | 2 | 3 | 4 | 5]}</span>
      </p>
    </div>
  );
}

export function DificuldadeCaindo({ series }: { series: SerieDeDificuldade[] }) {
  const { GRADE, TEXTO_SUAVE, EIXO } = useEixos();
  const reduzido = useMovimentoReduzido();
  const padrao = series.reduce<SerieDeDificuldade | null>((a, s) => (!a || s.pontos.length > a.pontos.length ? s : a), null);
  const [escolhida, setEscolhida] = useState(padrao?.tecnologia ?? "");
  const serie = series.find((s) => s.tecnologia === escolhida) ?? padrao;

  return (
    <CartaoDoGrafico
      titulo="Dificuldade caindo"
      descricao="Como você marcou cada card com a tecnologia. Quanto mais baixo, mais à vontade você ficou. Dificuldade nunca baixa o seu nível."
      icone={TrendingDown}
      linhas={(serie?.pontos ?? []).map((p) => ({ card: p.chave, data: p.rotulo, dificuldade: p.dificuldade, como_foi: FRASES_DIFICULDADE[p.dificuldade as 1 | 2 | 3 | 4 | 5] }))}
      colunas={[
        { chave: "card", rotulo: "Card" },
        { chave: "data", rotulo: "Data" },
        { chave: "dificuldade", rotulo: "Dificuldade (1 a 5)" },
        { chave: "como_foi", rotulo: "Como foi" },
      ]}
      arquivo="dificuldade-por-tecnologia"
      preencher
    >
      {!serie ? (
        <Vazio icone={TrendingDown}>Quando uma tecnologia aparecer em 2 cards registrados, a evolução dela aparece aqui.</Vazio>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <FiltroSelecao
              rotulo="Tecnologia"
              valor={serie.tecnologia}
              opcoes={series.map((s) => ({ valor: s.tecnologia, rotulo: `${s.tecnologia} (${s.pontos.length} cards)` }))}
              aoMudar={setEscolhida}
              todas={null}
            />
            <Legenda itens={[{ nome: serie.tecnologia, cor: COR_SERIE[1] }, { nome: "Até aqui, um card comprova a etapa", cor: TEXTO_SUAVE, tracejada: true }]} />
          </div>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={serie.pontos} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRADE} strokeDasharray="2 4" />
                <XAxis dataKey="rotulo" tickLine={false} axisLine={{ stroke: GRADE }} tick={EIXO} />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tickFormatter={(v: number) => ROTULO_CURTO[v] ?? String(v)}
                  tickLine={false}
                  axisLine={false}
                  tick={EIXO}
                  width={76}
                />
                <ReferenceLine y={3} stroke={TEXTO_SUAVE} strokeDasharray="4 4" />
                <Tooltip content={<DicaDaDificuldade />} cursor={{ stroke: GRADE }} />
                <Line type="monotone" dataKey="dificuldade" name={serie.tecnologia} stroke={COR_SERIE[1]} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={!reduzido} animationDuration={300} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {serie.pontos.map((p) =>
              p.url ? (
                <li key={`${p.chave}-${p.data}`}>
                  <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                    {p.chave}
                    <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                </li>
              ) : null,
            )}
          </ul>
        </>
      )}
    </CartaoDoGrafico>
  );
}

// ---------------------------------------------------------------- onde você brilha

export function OndeVoceBrilha({ areas }: { areas: AreaQueBrilha[] }) {
  const [aberta, setAberta] = useState<string | null>(null);
  const maximo = Math.max(1, ...areas.map((c) => c.total));
  const selecionada = areas.find((c) => c.area === aberta) ?? null;
  return (
    <CartaoDoGrafico
      titulo="Onde você brilha"
      descricao="Evidências do seu trabalho por especialização, como Backend ou Qualidade. Toque numa barra para ver de onde cada uma veio."
      icone={Waypoints}
      linhas={areas.flatMap((c) => c.competencias.map((k) => ({ area: c.area, competencia: k.nome, evidencias: k.evidencias.length })))}
      colunas={[
        { chave: "area", rotulo: "Especialização" },
        { chave: "competencia", rotulo: "Competência ou tecnologia" },
        { chave: "evidencias", rotulo: "Evidências" },
      ]}
      arquivo="onde-voce-brilha"
      preencher
    >
      <BarrasHorizontais
        barras={areas.map((c) => ({ chave: c.area, rotulo: c.area, valor: c.total, sufixo: `${c.competencias.length} ${c.competencias.length === 1 ? "item" : "itens"}` }))}
        maximo={maximo}
        series={[{ nome: "Evidências", serie: 1 }]}
        aoClicar={(chave) => setAberta((a) => (a === chave ? null : chave))}
        selecionada={aberta}
        vazio="As evidências do seu trabalho aparecem aqui, agrupadas por especialização."
        limite={6}
      />
      {selecionada && (
        <div className="mt-4 space-y-3 border-t pt-4">
          {selecionada.competencias.map((k) => (
            <div key={k.nome}>
              <p className="text-sm font-medium text-foreground">{k.nome}</p>
              <ul className="divide-y">
                {k.evidencias.map((e) => (
                  <LinhaEvidencia key={e.id} e={e} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </CartaoDoGrafico>
  );
}
