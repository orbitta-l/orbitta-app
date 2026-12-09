// Gráficos do painel e da ficha (docs/identidade-visual.md, Gráficos): barras
// verticais e radar, até 2 séries (azul e depois cobre), legenda sempre
// visível com 2 séries, dica ao passar o mouse e tabela alternativa. Os
// filtros ficam numa linha acima do que eles recortam.

import { useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Table2, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";
import { useTemaEscuro } from "@/shared/ui/useTemaEscuro";
import { type EstadoPainel, paletaGrafico } from "../estado";
import { LIMITE_VERTICAL, ordenarPorValor } from "../barras";

// ---------------------------------------------------------------- filtros

export interface OpcaoDeFiltro {
  valor: string;
  rotulo: string;
}

/** Linha única de filtros, alinhada à esquerda, acima dos gráficos que ela recorta. */
export function LinhaDeFiltros({ children, aoLimpar }: { children: ReactNode; aoLimpar?: () => void }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl bg-secondary/40 p-3" role="group" aria-label="Filtros">
      {children}
      {aoLimpar && (
        <button type="button" onClick={aoLimpar} className="ml-auto rounded-lg px-2 py-1.5 text-xs text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-marca-cobre">
          Limpar filtros
        </button>
      )}
    </div>
  );
}

/** Seleção simples (HTML nativo: teclado e leitor de tela de graça). "" = todas. */
export function FiltroSelecao({
  rotulo,
  valor,
  opcoes,
  aoMudar,
  todas = "Todas",
  desabilitado,
}: {
  rotulo: string;
  valor: string;
  opcoes: OpcaoDeFiltro[];
  aoMudar: (v: string) => void;
  todas?: string | null;
  desabilitado?: boolean;
}) {
  return (
    <label className="flex min-w-[10rem] flex-col gap-1 text-xs text-muted-foreground">
      {rotulo}
      <select
        value={valor}
        disabled={desabilitado}
        onChange={(e) => aoMudar(e.target.value)}
        className="h-9 rounded-lg border bg-card px-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre disabled:opacity-50"
      >
        {todas !== null && <option value="">{todas}</option>}
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>{o.rotulo}</option>
        ))}
      </select>
    </label>
  );
}

/** Botões de escolha única (ex.: técnicas ou comportamentais). */
export function FiltroSegmentado<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: T;
  opcoes: { valor: T; rotulo: string }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
      <span id={`seg-${rotulo}`}>{rotulo}</span>
      <div role="radiogroup" aria-labelledby={`seg-${rotulo}`} className="flex min-h-9 flex-wrap rounded-lg border bg-card p-0.5">
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={valor === o.valor}
            onClick={() => aoMudar(o.valor)}
            className={cn(
              "min-h-8 rounded-md px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
              valor === o.valor ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary/60",
            )}
          >
            {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- peças comuns

export interface SerieDoGrafico {
  chave: string;
  nome: string;
  /** 1 = azul, 2 = cobre. */
  serie: 1 | 2;
  /** Traço tracejado (radar): segunda pista além da cor. */
  tracejada?: boolean;
}

function corDaSerie(paleta: ReturnType<typeof paletaGrafico>, serie: 1 | 2) {
  return serie === 1 ? paleta.serie1 : paleta.serie2;
}

/** Legenda com a forma da marca (retângulo nas barras, traço no radar). Só aparece com 2 séries ou mais. */
function Legenda({ series, paleta, forma }: { series: SerieDoGrafico[]; paleta: ReturnType<typeof paletaGrafico>; forma: "barra" | "linha" }) {
  if (series.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-4 text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.chave} className="flex items-center gap-1.5">
          {forma === "barra" ? (
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: corDaSerie(paleta, s.serie) }} aria-hidden="true" />
          ) : (
            <svg width="16" height="6" aria-hidden="true">
              <line x1="0" y1="3" x2="16" y2="3" stroke={corDaSerie(paleta, s.serie)} strokeWidth="2" strokeDasharray={s.tracejada ? "3 2" : undefined} />
            </svg>
          )}
          {s.nome}
        </li>
      ))}
    </ul>
  );
}

/** Dica: o valor em destaque, o nome da série em seguida, com um traço da cor da série. */
function Dica({
  active,
  payload,
  label,
  formatar,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string; stroke?: string; fill?: string; payload?: Record<string, unknown> }[];
  label?: string;
  formatar: (valor: number) => string;
}) {
  if (!active || !payload?.length) return null;
  const titulo = (payload[0]?.payload?.rotuloCompleto as string | undefined) ?? label;
  return (
    <div className="rounded-xl border bg-card px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium text-foreground">{titulo}</p>
      <ul className="space-y-0.5">
        {payload.map((p) => (
          <li key={p.name} className="flex items-center gap-2">
            <span className="h-0.5 w-3 rounded-full" style={{ background: p.stroke ?? p.fill ?? p.color }} aria-hidden="true" />
            <span className="font-semibold text-foreground">{formatar(Number(p.value ?? 0))}</span>
            <span className="text-muted-foreground">{p.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AlternarTabela({ tabela, aoAlternar }: { tabela: boolean; aoAlternar: () => void }) {
  return (
    <button
      type="button"
      onClick={aoAlternar}
      aria-pressed={tabela}
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-primary outline-none hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-marca-cobre"
    >
      {tabela ? <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" /> : <Table2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />}
      {tabela ? "Ver gráfico" : "Ver tabela"}
    </button>
  );
}

function Tabela({ linhas, series, rotuloDaLinha, formatar }: { linhas: Record<string, unknown>[]; series: SerieDoGrafico[]; rotuloDaLinha: string; formatar: (n: number) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th className="py-2 pr-4 font-medium">{rotuloDaLinha}</th>
            {series.map((s) => <th key={s.chave} className="py-2 pr-4 font-medium">{s.nome}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y">
          {linhas.map((l, i) => (
            <tr key={i}>
              <td className="py-2 pr-4">{String(l.rotuloCompleto ?? l.rotulo)}</td>
              {series.map((s) => <td key={s.chave} className="py-2 pr-4">{formatar(Number(l[s.chave] ?? 0))}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const curto = (texto: string, max = 16) => (texto.length > max ? `${texto.slice(0, max - 1)}…` : texto);

// ---------------------------------------------------------------- barras deitadas

/**
 * Barras horizontais com uma ou duas séries, do maior para o menor, com o
 * rótulo inteiro e o número ao lado de cada barra. Mostra as "limite" primeiras
 * e um botão para ver todas. Nunca fica mais larga que o cartão.
 */
export function BarrasDeitadas({
  dados,
  series,
  estado,
  formatar,
  limite = 10,
}: {
  dados: ({ rotulo: string } & Record<string, number | string>)[];
  series: SerieDoGrafico[];
  estado: EstadoPainel;
  formatar: (n: number) => string;
  limite?: number;
}) {
  const [todas, setTodas] = useState(false);
  const paleta = paletaGrafico(estado, useTemaEscuro());
  const ordenadas = ordenarPorValor(dados, series.map((s) => s.chave));
  const visiveis = todas ? ordenadas : ordenadas.slice(0, limite);
  const maximo = Math.max(1, ...dados.flatMap((d) => series.map((s) => Number(d[s.chave] ?? 0))));
  const largura = (v: number) => `${Math.max(0, Math.min(100, (v / maximo) * 100))}%`;

  return (
    <div className="min-w-0">
      <ul className="space-y-3">
        {visiveis.map((d) => {
          const dica = `${d.rotulo}: ${series.map((s) => `${s.nome}, ${formatar(Number(d[s.chave] ?? 0))}`).join("; ")}`;
          return (
            <li key={d.rotulo} title={dica} className="sm:grid sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:items-center sm:gap-4">
              <span className="block truncate text-sm text-foreground">{d.rotulo}</span>
              <span role="img" aria-label={dica} className="mt-1 block space-y-1 sm:mt-0">
                {series.map((s) => {
                  const v = Number(d[s.chave] ?? 0);
                  return (
                    <span key={s.chave} className="flex items-center gap-2">
                      <span className="h-2.5 flex-1 rounded-full bg-muted">
                        <span className="block h-2.5 rounded-full" style={{ width: largura(v), background: corDaSerie(paleta, s.serie) }} />
                      </span>
                      <span className="w-6 shrink-0 text-right text-xs font-medium tabular-nums text-foreground">{v}</span>
                    </span>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>
      {ordenadas.length > limite && (
        <button
          type="button"
          onClick={() => setTodas((t) => !t)}
          aria-expanded={todas}
          className="mt-4 rounded-lg px-2 py-1 text-sm font-medium text-primary outline-none hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-marca-cobre"
        >
          {todas ? `Mostrar só as ${limite} primeiras` : `Mostrar todas (${ordenadas.length})`}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- barras verticais

/**
 * Barras verticais com uma ou duas séries. Com mais de LIMITE_VERTICAL itens,
 * vira barras deitadas (BarrasDeitadas): rótulos inteiros, em ordem, sem
 * esticar a página. "cores" pinta cada barra (escala de intensidade) quando há
 * uma série só.
 */
export function BarrasVerticais({
  dados,
  series,
  estado,
  formatar,
  rotuloDaLinha,
  vazio,
  cores,
  altura = 280,
}: {
  dados: ({ rotulo: string } & Record<string, number | string>)[];
  series: SerieDoGrafico[];
  estado: EstadoPainel;
  formatar: (n: number) => string;
  rotuloDaLinha: string;
  vazio: string;
  cores?: string[];
  altura?: number;
}) {
  const [tabela, setTabela] = useState(false);
  const reduzido = useMovimentoReduzido();
  const paleta = paletaGrafico(estado, useTemaEscuro());
  if (!dados.length) return <p className="py-10 text-center text-sm text-muted-foreground">{vazio}</p>;

  const linhas = dados.map((d) => ({ ...d, rotuloCompleto: d.rotulo, rotulo: curto(d.rotulo) }));
  const deitadas = dados.length > LIMITE_VERTICAL;
  const largura = Math.max(dados.length * (series.length > 1 ? 72 : 56), 280);
  const inclinar = dados.length > 5;
  const maximo = Math.max(1, ...dados.flatMap((d) => series.map((s) => Number(d[s.chave] ?? 0))));

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Legenda series={series} paleta={paleta} forma="barra" />
        <AlternarTabela tabela={tabela} aoAlternar={() => setTabela(!tabela)} />
      </div>
      {tabela ? (
        <Tabela linhas={linhas} series={series} rotuloDaLinha={rotuloDaLinha} formatar={formatar} />
      ) : deitadas ? (
        <BarrasDeitadas dados={dados} series={series} estado={estado} formatar={formatar} />
      ) : (
        <div className="overflow-x-auto">
          <div style={{ minWidth: largura, height: altura + (inclinar ? 40 : 0) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={linhas} margin={{ top: 8, right: 8, bottom: inclinar ? 40 : 8, left: -16 }} barGap={2} barCategoryGap="22%">
                <CartesianGrid vertical={false} stroke={paleta.grade} strokeDasharray="2 4" />
                <XAxis
                  dataKey="rotulo"
                  tickLine={false}
                  axisLine={{ stroke: paleta.grade }}
                  interval={0}
                  angle={inclinar ? -35 : 0}
                  textAnchor={inclinar ? "end" : "middle"}
                  tick={{ fontSize: 12, fill: paleta.textoSuave }}
                />
                <YAxis allowDecimals={false} domain={[0, maximo]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: paleta.textoSuave }} />
                {estado === "ativo" && (
                  <Tooltip cursor={{ fill: paleta.grade, fillOpacity: 0.25 }} content={<Dica formatar={formatar} />} />
                )}
                {series.map((s) => (
                  <Bar
                    key={s.chave}
                    dataKey={s.chave}
                    name={s.nome}
                    fill={corDaSerie(paleta, s.serie)}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                    isAnimationActive={paleta.animar && !reduzido}
                    animationDuration={300}
                  >
                    {cores && series.length === 1 && linhas.map((_, i) => <Cell key={i} fill={cores[i % cores.length]} />)}
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- radar

/** Rótulos dos anéis do radar: 0 = nada comprovado, 1 a 4 = M1 a M4. */
const ANEIS = ["", "M1", "M2", "M3", "M4"];

/**
 * Radar de níveis (0 a 4) por eixo. Precisa de 3 eixos ou mais; com menos, o
 * chamador mostra a lista. A segunda série é tracejada, para não depender só
 * da cor.
 */
export function RadarDeNiveis({
  eixos,
  series,
  altura = 360,
}: {
  eixos: ({ rotulo: string } & Record<string, number | string>)[];
  series: SerieDoGrafico[];
  altura?: number;
}) {
  const reduzido = useMovimentoReduzido();
  const paleta = paletaGrafico("ativo", useTemaEscuro());
  const dados = eixos.map((e) => ({ ...e, rotuloCompleto: e.rotulo, rotulo: curto(e.rotulo, 18) }));
  const formatar = (n: number) => (n ? ANEIS[n] : "nada ainda");
  return (
    <div>
      <div className="mb-2">
        <Legenda series={series} paleta={paleta} forma="linha" />
      </div>
      <div style={{ height: altura }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={dados} outerRadius="72%">
            <PolarGrid stroke={paleta.grade} />
            <PolarAngleAxis dataKey="rotulo" tick={{ fontSize: 11, fill: paleta.textoSuave }} />
            <PolarRadiusAxis domain={[0, 4]} tickCount={5} angle={90} tick={{ fontSize: 10, fill: paleta.textoSuave }} tickFormatter={(v: number) => ANEIS[v] ?? ""} axisLine={false} />
            <Tooltip content={<Dica formatar={formatar} />} />
            {series.map((s) => (
              <Radar
                key={s.chave}
                dataKey={s.chave}
                name={s.nome}
                stroke={corDaSerie(paleta, s.serie)}
                strokeWidth={2}
                strokeDasharray={s.tracejada ? "5 4" : undefined}
                fill={corDaSerie(paleta, s.serie)}
                fillOpacity={s.serie === 1 ? 0.22 : 0.08}
                dot={{ r: 3, strokeWidth: 0, fill: corDaSerie(paleta, s.serie) }}
                isAnimationActive={!reduzido}
                animationDuration={300}
              />
            ))}
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
