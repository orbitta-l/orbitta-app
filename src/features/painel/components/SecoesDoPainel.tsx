// Seções do painel do líder com gráficos de barras verticais e filtros
// (docs/identidade-visual.md, Gráficos). Cada seção tem a sua linha de filtros
// acima do gráfico que ela recorta.

import { useMemo, useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import type { RegistroDoQuadro } from "../api";
import type { EstadoPainel } from "../estado";
import { paletaGrafico } from "../estado";
import { useTemaEscuro } from "@/shared/ui/useTemaEscuro";
import {
  distribuicaoDeNiveis,
  filtrarCompetencias,
  impedimentosPorCategoria,
  opcoesDeFiltro,
  ROTULO_NIVEL,
  type ItemDoMapa,
  type NivelGeral,
  type TipoFiltro,
} from "../painel";
import { BarrasVerticais, FiltroSegmentado, FiltroSelecao, LinhaDeFiltros } from "./GraficosFiltraveis";

/** Moldura das seções do painel. */
export function Secao({ titulo, descricao, icone: Icone, children }: { titulo: string; descricao: string; icone?: LucideIcon; children: ReactNode }) {
  return (
    <Card className="mb-8 min-w-0 rounded-3xl border-0 p-4 shadow-sm sm:p-6">
      <h3 className="flex items-center gap-2 font-subtitulo text-xl text-foreground">
        {Icone && <Icone className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />}
        {titulo}
      </h3>
      <p className="mb-5 text-sm text-muted-foreground">{descricao}</p>
      {children}
    </Card>
  );
}

const pessoas = (n: number) => `${n} ${n === 1 ? "pessoa" : "pessoas"}`;
const comoOpcoes = (lista: string[]) => lista.map((v) => ({ valor: v, rotulo: v }));

/** Competências do time: quantas pessoas comprovaram e quantas declararam, com filtros. */
export function CompetenciasDoTime({ itens, totalPessoas, estado }: { itens: ItemDoMapa[]; totalPessoas: number; estado: EstadoPainel }) {
  const [tipo, setTipo] = useState<TipoFiltro>("tecnica");
  const [categoria, setCategoria] = useState("");
  const [especializacao, setEspecializacao] = useState("");
  const opcoes = opcoesDeFiltro(itens, { tipo, categoria });
  const filtrados = filtrarCompetencias(itens, { tipo, categoria, especializacao });
  const comportamental = tipo === "comportamental";

  return (
    <>
      <LinhaDeFiltros
        aoLimpar={categoria || especializacao ? () => (setCategoria(""), setEspecializacao("")) : undefined}
      >
        <FiltroSegmentado
          rotulo="Tipo"
          valor={tipo}
          opcoes={[
            { valor: "tecnica", rotulo: "Técnicas" },
            { valor: "comportamental", rotulo: "Comportamentais" },
            { valor: "todas", rotulo: "Todas" },
          ]}
          aoMudar={(v) => (setTipo(v), setCategoria(""), setEspecializacao(""))}
        />
        <FiltroSelecao rotulo="Categoria" valor={categoria} opcoes={comoOpcoes(opcoes.categorias)} aoMudar={(v) => (setCategoria(v), setEspecializacao(""))} />
        <FiltroSelecao
          rotulo="Especialização"
          valor={especializacao}
          opcoes={comoOpcoes(opcoes.especializacoes)}
          aoMudar={setEspecializacao}
          desabilitado={!categoria || opcoes.especializacoes.length === 0}
        />
      </LinhaDeFiltros>
      <BarrasVerticais
        estado={estado}
        dados={filtrados.map((i) => ({ rotulo: i.nome, comprovaram: i.comprovaram, declararam: i.declararam }))}
        series={
          comportamental
            ? [{ chave: "comprovaram", nome: "Observaram na avaliação", serie: 1 }]
            : [
                { chave: "comprovaram", nome: "Comprovaram com trabalho", serie: 1 },
                { chave: "declararam", nome: "Declararam na autoavaliação", serie: 2 },
              ]
        }
        formatar={pessoas}
        rotuloDaLinha="Competência"
        vazio="Nenhuma competência com pessoas neste filtro."
      />
      <p className="mt-3 text-xs text-muted-foreground">
        Escala: {pessoas(totalPessoas)} do time. Declarar não sobe nível: mostra onde vale olhar e a quem pedir ajuda.
      </p>
    </>
  );
}

const VISOES = [
  { valor: "geral" as const, rotulo: "Geral" },
  { valor: "tecnico" as const, rotulo: "Técnico" },
  { valor: "comportamental" as const, rotulo: "Comportamental" },
];

/** Quantas pessoas estão em cada nível, na escala de intensidade (do mais claro ao mais escuro). */
export function NiveisDoTime({
  maturidades,
  estado,
}: {
  maturidades: { nivel: NivelGeral; nivel_tecnico: NivelGeral; nivel_comportamental: NivelGeral }[];
  estado: EstadoPainel;
}) {
  const [visao, setVisao] = useState<(typeof VISOES)[number]["valor"]>("geral");
  const dados = distribuicaoDeNiveis(maturidades, visao);
  const escuro = useTemaEscuro();
  return (
    <>
      <LinhaDeFiltros>
        <FiltroSegmentado<typeof visao> rotulo="Visão" valor={visao} opcoes={VISOES} aoMudar={setVisao} />
      </LinhaDeFiltros>
      <BarrasVerticais
        estado={estado}
        dados={maturidades.length ? dados.map((d) => ({ rotulo: ROTULO_NIVEL[d.nivel], pessoas: d.pessoas })) : []}
        series={[{ chave: "pessoas", nome: "Pessoas", serie: 1 }]}
        cores={paletaGrafico(estado, escuro).escala}
        formatar={pessoas}
        rotuloDaLinha="Nível"
        vazio="Aparece quando a primeira avaliação de um liderado estiver completa."
        altura={240}
      />
    </>
  );
}

const PERIODOS = [
  { valor: "7", rotulo: "Últimos 7 dias" },
  { valor: "30", rotulo: "Últimos 30 dias" },
  { valor: "90", rotulo: "Últimos 90 dias" },
];

/** Barreiras (obstáculos de fora do time) por categoria, com filtro de período e de liderado. */
export function ImpedimentosDoTime({
  registros,
  liderados,
  estado,
}: {
  registros: RegistroDoQuadro[];
  liderados: { id: string; nome: string }[];
  estado: EstadoPainel;
}) {
  const [periodo, setPeriodo] = useState("");
  const [pessoa, setPessoa] = useState("");
  const dados = useMemo(() => {
    const desde = periodo ? Date.now() - Number(periodo) * 86_400_000 : 0;
    return impedimentosPorCategoria(
      registros.filter((r) => (!pessoa || r.pessoa_id === pessoa) && (!desde || new Date(r.atualizado_em).getTime() >= desde)),
    );
  }, [registros, periodo, pessoa]);
  const ordenados = [...liderados].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <>
      <LinhaDeFiltros aoLimpar={periodo || pessoa ? () => (setPeriodo(""), setPessoa("")) : undefined}>
        <FiltroSelecao rotulo="Período" valor={periodo} opcoes={PERIODOS} aoMudar={setPeriodo} todas="Desde o início" />
        <FiltroSelecao rotulo="Liderado" valor={pessoa} opcoes={ordenados.map((l) => ({ valor: l.id, rotulo: l.nome }))} aoMudar={setPessoa} todas="Todo o time" />
      </LinhaDeFiltros>
      <BarrasVerticais
        estado={estado}
        dados={dados.map((i) => ({ rotulo: i.rotulo, cards: i.cards }))}
        series={[{ chave: "cards", nome: "Cards", serie: 1 }]}
        formatar={(n) => `${n} card${n === 1 ? "" : "s"}`}
        rotuloDaLinha="Categoria"
        vazio="Nenhuma barreira nos cards deste filtro."
        altura={240}
      />
      {/* Tempo travado (RF15): da marcação da barreira até voltar para "nenhuma" ou o card ser concluído. */}
      {dados.some((i) => i.dias > 0) && (
        <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {dados
            .filter((i) => i.dias > 0)
            .map((i) => (
              <div key={i.categoria} className="flex justify-between gap-4 border-b py-1.5">
                <dt className="text-muted-foreground">{i.rotulo}</dt>
                <dd className="font-medium">
                  {i.dias.toLocaleString("pt-BR")} {i.dias === 1 ? "dia travado" : "dias travados"}
                </dd>
              </div>
            ))}
        </dl>
      )}
    </>
  );
}
