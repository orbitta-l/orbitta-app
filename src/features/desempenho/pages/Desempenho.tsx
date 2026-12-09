// Desempenho do time (/lider/desempenho; RF22, ADR 0015): painel analítico.
//   A. Competências e maturidade; B. Distância para o modelo de cargo;
//   C. Destaques do time (competências, nunca pessoas); D. Barreiras.
// Filtros numa barra única (período, tipo, liderado, comparar com o período
// anterior); cada gráfico alterna tabela, exporta CSV e abre em tela cheia.
// Pessoas em ordem alfabética; dificuldade não entra em nenhum número.

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Compass, Construction, ExternalLink, Gauge, Mountain, Route, Sparkles, Target } from "lucide-react";
import MaturityQuadrantChart from "@/charts/MaturityQuadrantChart";
import { CabecalhoPagina, Carregando, ErroCarregamento } from "@/shared/ui/Pagina";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";
import { useTemaEscuro } from "@/shared/ui/useTemaEscuro";
import { paletaGrafico } from "@/features/painel/estado";
import { CriarTimeCard } from "@/features/time/components/CriarTimeCard";
import { useMeuTime } from "@/features/time/hooks";
import { useComparacao } from "@/features/time/hooks";
import { pontosDaMatriz } from "@/features/painel/painel";
import { CompetenciasDoTime, ImpedimentosDoTime, NiveisDoTime } from "@/features/painel/components/SecoesDoPainel";
import { FiltroSegmentado, FiltroSelecao, LinhaDeFiltros, RadarDeNiveis } from "@/features/painel/components/GraficosFiltraveis";
import { useDesempenhoDoTime } from "../hooks";
import { BarrasHorizontais, CartaoDoGrafico, COR_SERIE } from "../components/CartaoDoGrafico";
import { barreirasAbertas, destaquesDoTime, etapasPorMes, gapsDoTime, prontidaoPorLiderado } from "../desempenho";

type Tipo = "todas" | "tecnica" | "comportamental";
const PERIODOS = [
  { valor: "3", rotulo: "3 meses" },
  { valor: "6", rotulo: "6 meses" },
  { valor: "12", rotulo: "12 meses" },
];
const ANEL = ["nada ainda", "M1", "M2", "M3", "M4"];
const nivelTexto = (n: number) => (n ? `${ANEL[Math.round(n)] ?? ""} (${n.toLocaleString("pt-BR")})` : "nada ainda");

function SecaoTitulo({ letra, titulo, descricao }: { letra: string; titulo: string; descricao: string }) {
  return (
    <div className="mb-4 mt-10 first:mt-0">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">Seção {letra}</p>
      <h2 className="font-subtitulo text-2xl">{titulo}</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{descricao}</p>
    </div>
  );
}

function RadarDoLiderado({ pessoa }: { pessoa: { id: string; nome: string } }) {
  const consulta = useComparacao([pessoa, pessoa]);
  const competencias = consulta.data?.[0]?.competencias ?? [];
  const valor = { M1: 1, M2: 2, M3: 3, M4: 4 } as const;
  const eixos = competencias.filter((c) => c.comprovado || c.declarado).slice(0, 16);
  if (consulta.isLoading) return <Carregando />;
  if (eixos.length < 3) return <p className="text-sm text-muted-foreground">O radar precisa de 3 competências ou mais com algo comprovado ou declarado.</p>;
  return (
    <RadarDeNiveis
      eixos={eixos.map((c) => ({ rotulo: c.nome, comprovado: c.comprovado ? valor[c.comprovado] : 0, declarado: c.declarado ? valor[c.declarado] : 0 }))}
      series={[
        { chave: "comprovado", nome: "Comprovado", serie: 1 },
        { chave: "declarado", nome: "Declarado", serie: 2, tracejada: true },
      ]}
    />
  );
}

function Conteudo({ time }: { time: { id: string; nome: string } }) {
  const { painel: p, liderados, extra } = useDesempenhoDoTime(time.id);
  const [periodo, setPeriodo] = useState("6");
  const [tipo, setTipo] = useState<Tipo>("todas");
  const [pessoaId, setPessoaId] = useState("");
  const [comparar, setComparar] = useState(false);
  const [gapAberto, setGapAberto] = useState<string | null>(null);
  const reduzido = useMovimentoReduzido();
  const cores = paletaGrafico("ativo", useTemaEscuro());


  if (p.carregando) return <Carregando texto="Montando o desempenho do time..." />;
  if (p.erro || !p.dados) return <ErroCarregamento erro={p.erro} tentarDeNovo={p.tentarDeNovo} />;

  const filtroTipo = tipo === "todas" ? undefined : tipo;
  const escolhidos = pessoaId ? liderados.filter((l) => l.id === pessoaId) : liderados;
  const idsEscolhidos = new Set(escolhidos.map((l) => l.id));
  const nomes = new Map(liderados.map((l) => [l.id, l.nome]));
  const agora = new Date();

  const pessoas = (extra.data?.pessoas ?? []).filter((x) => idsEscolhidos.has(x.id));
  const { linhas: gaps, naoObservadas } = gapsDoTime(pessoas, { tipo: filtroTipo });
  const destaques = destaquesDoTime(gaps);
  const prontidao = prontidaoPorLiderado(escolhidos, p.maturidades);
  const meses = Number(periodo);
  const etapas = etapasPorMes(
    (extra.data?.etapas ?? []).filter((e) => e.status === "comprovada" && e.comprovada_em && idsEscolhidos.has(e.pessoa_id)).map((e) => e.comprovada_em!),
    meses,
    agora,
  );
  const abertas = barreirasAbertas((extra.data?.barreiras ?? []).filter((b) => idsEscolhidos.has(b.pessoa_id)), nomes, agora);
  const linhaAberta = gaps.find((g) => g.competenciaId === gapAberto);
  const comEtapaAtiva = linhaAberta
    ? linhaAberta.idsAbaixo.filter((id) =>
        (extra.data?.etapas ?? []).some((e) => e.pessoa_id === id && e.status === "ativa" && linhaAberta.nome.toLowerCase().includes(e.tecnologia.toLowerCase())),
      ).length
    : 0;
  const concluidas = new Set(liderados.filter((l) => p.situacoes.get(l.id)?.concluida).map((l) => l.id));
  const ativo = p.estado === "ativo";
  const pessoaEscolhida = liderados.find((l) => l.id === pessoaId);

  return (
    <>
      <div className="sticky top-14 z-10 -mx-4 mb-6 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:top-0">
        <LinhaDeFiltros aoLimpar={tipo !== "todas" || pessoaId || comparar || periodo !== "6" ? () => (setTipo("todas"), setPessoaId(""), setComparar(false), setPeriodo("6")) : undefined}>
          <FiltroSelecao rotulo="Período" valor={periodo} opcoes={PERIODOS} aoMudar={setPeriodo} todas={null} />
          <FiltroSegmentado
            rotulo="Tipo"
            valor={tipo}
            opcoes={[{ valor: "todas", rotulo: "Todas" }, { valor: "tecnica", rotulo: "Técnica" }, { valor: "comportamental", rotulo: "Comportamental" }]}
            aoMudar={(v) => setTipo(v as Tipo)}
          />
          <FiltroSelecao rotulo="Liderado" valor={pessoaId} opcoes={liderados.map((l) => ({ valor: l.id, rotulo: l.nome }))} aoMudar={setPessoaId} todas="Todo o time" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={comparar} onChange={(e) => setComparar(e.target.checked)} className="h-4 w-4 accent-primary" />
            Comparar com o período anterior
          </label>
        </LinhaDeFiltros>
      </div>

      <SecaoTitulo letra="A" titulo="Competências e maturidade" descricao="Quem comprovou o quê com trabalho, os níveis do time e a prontidão para o próximo nível." />
      <div className="grid gap-6">
        <MaturityQuadrantChart empty={!ativo} teamMembers={pontosDaMatriz(escolhidos, p.maturidades, concluidas)} rotaDoMembro={(id) => `/lider/time/${id}`} />
        <CartaoDoGrafico
          titulo="Competências do time"
          descricao="Quantas pessoas comprovaram (série 1) e quantas só declararam (série 2), por competência."
          icone={Compass}
          linhas={p.dados.competenciasDoTime.map((c) => ({ ...c }))}
          colunas={[{ chave: "nome", rotulo: "Competência" }, { chave: "comprovaram", rotulo: "Comprovaram" }, { chave: "declararam", rotulo: "Declararam" }]}
          arquivo="competencias-do-time"
        >
          <CompetenciasDoTime itens={p.dados.competenciasDoTime} totalPessoas={liderados.length} estado={p.dados.competenciasDoTime.length ? "ativo" : p.estado} />
        </CartaoDoGrafico>
        <div className="grid gap-6 lg:grid-cols-2">
          <CartaoDoGrafico
            titulo="Contagem por maturidade"
            descricao="De em formação a M4, entre quem tem a primeira avaliação completa."
            icone={BarChart3}
            linhas={[...p.maturidades.values()].map((m) => ({ pessoa: nomes.get(m.pessoa_id) ?? "", nivel: m.nivel }))}
            colunas={[{ chave: "pessoa", rotulo: "Liderado" }, { chave: "nivel", rotulo: "Nível" }]}
            arquivo="contagem-por-maturidade"
          >
            <NiveisDoTime maturidades={[...p.maturidades.values()].filter((m) => idsEscolhidos.has(m.pessoa_id))} estado={p.estado} />
          </CartaoDoGrafico>
          <CartaoDoGrafico
            titulo="Prontidão para o próximo nível"
            descricao="Percentual do caminho até o próximo nível, por liderado, em ordem alfabética."
            icone={Gauge}
            linhas={prontidao.map((x) => ({ liderado: x.nome, cargo: x.cargo ?? "", prontidao: `${x.pct}%` }))}
            colunas={[{ chave: "liderado", rotulo: "Liderado" }, { chave: "cargo", rotulo: "Cargo" }, { chave: "prontidao", rotulo: "Prontidão" }]}
            arquivo="prontidao"
          >
            <BarrasHorizontais
              barras={prontidao.map((x) => ({ chave: x.id, rotulo: x.nome, valor: x.pct, sufixo: x.cargo ?? undefined }))}
              maximo={100}
              series={[{ nome: "Prontidão", serie: 1 }]}
              formatar={(n) => `${n}%`}
              vazio="A prontidão aparece depois da primeira avaliação completa."
            />
          </CartaoDoGrafico>
        </div>
        <CartaoDoGrafico
          titulo="Evolução das etapas comprovadas"
          descricao={comparar ? "Por mês; a série 2 é o mesmo intervalo do período anterior." : "Etapas de trilha comprovadas no trabalho, por mês."}
          icone={Route}
          linhas={etapas.map((e) => ({ mes: e.mes, etapas: e.etapas, anterior: e.anterior }))}
          colunas={[{ chave: "mes", rotulo: "Mês" }, { chave: "etapas", rotulo: "Etapas" }, ...(comparar ? [{ chave: "anterior", rotulo: "Período anterior" }] : [])]}
          arquivo="etapas-comprovadas"
        >
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={etapas} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 4" vertical={false} stroke={cores.grade} />
                <XAxis dataKey="mes" tickLine={false} axisLine={{ stroke: cores.grade }} tick={{ fontSize: 12, fill: cores.textoSuave }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: cores.textoSuave }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, color: "hsl(var(--card-foreground))" }} cursor={{ stroke: cores.grade }} />
                {comparar && <Legend />}
                <Line type="monotone" dataKey="etapas" name="Este período" stroke={COR_SERIE[1]} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={!reduzido} animationDuration={300} />
                {comparar && <Line type="monotone" dataKey="anterior" name="Período anterior" stroke={COR_SERIE[2]} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} isAnimationActive={!reduzido} animationDuration={300} />}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CartaoDoGrafico>
        {pessoaEscolhida && (
          <CartaoDoGrafico
            titulo={`Radar de ${pessoaEscolhida.nome}`}
            descricao="De 0 a 4 (anéis M1 a M4): comprovado na série 1, declarado tracejado na série 2."
            icone={Target}
            linhas={[]}
            colunas={[]}
            arquivo="radar"
          >
            <RadarDoLiderado pessoa={{ id: pessoaEscolhida.id, nome: pessoaEscolhida.nome }} />
          </CartaoDoGrafico>
        )}
      </div>

      <SecaoTitulo letra="B" titulo="Distância para o modelo de cargo" descricao="Nível esperado pelo modelo de cargo contra o nível médio atual do time, da maior distância para a menor. Competência ainda não observada fica fora da conta." />
      <CartaoDoGrafico
        titulo="Esperado e atual por competência"
        icone={Target}
        linhas={gaps.map((g) => ({ competencia: g.nome, esperado: g.esperado, atual: g.medio, distancia: g.distancia, abaixo: g.abaixo }))}
        colunas={[{ chave: "competencia", rotulo: "Competência" }, { chave: "esperado", rotulo: "Esperado" }, { chave: "atual", rotulo: "Atual" }, { chave: "distancia", rotulo: "Distância" }, { chave: "abaixo", rotulo: "Abaixo do esperado" }]}
        arquivo="distancia-para-o-modelo"
      >
        <BarrasHorizontais
          barras={gaps.map((g) => ({ chave: g.competenciaId, rotulo: g.nome, valor: g.medio, valor2: g.esperado }))}
          maximo={4}
          series={[{ nome: "Nível médio atual", serie: 1 }, { nome: "Esperado pelo modelo", serie: 2 }]}
          formatar={nivelTexto}
          aoClicar={(id) => setGapAberto((a) => (a === id ? null : id))}
          selecionada={gapAberto}
          limite={10}
          vazio="Sem competências observadas com nível esperado no modelo de cargo."
        />
        {linhaAberta && (
          <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm" role="status">
            {linhaAberta.nome}: {linhaAberta.abaixo} {linhaAberta.abaixo === 1 ? "liderado está" : "liderados estão"} abaixo do esperado;{" "}
            {comEtapaAtiva} já {comEtapaAtiva === 1 ? "tem" : "têm"} etapa de trilha ativa ligada a ela.
          </p>
        )}
        {naoObservadas.length > 0 && (
          <div className="mt-5">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Ainda não observadas (fora da conta)</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {naoObservadas.map((n) => (
                <li key={n.competenciaId} className="rounded-full border px-3 py-1 text-xs">{n.nome} · {n.pessoas} {n.pessoas === 1 ? "pessoa" : "pessoas"}</li>
              ))}
            </ul>
          </div>
        )}
      </CartaoDoGrafico>

      <SecaoTitulo letra="C" titulo="Destaques do time" descricao="Sempre sobre competências, nunca sobre pessoas." />
      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoDoGrafico
          titulo="Competências mais fortes do time"
          descricao="Maior nível médio comprovado."
          icone={Sparkles}
          linhas={destaques.maisFortes.map((d) => ({ competencia: d.nome, nivel_medio: d.medio }))}
          colunas={[{ chave: "competencia", rotulo: "Competência" }, { chave: "nivel_medio", rotulo: "Nível médio" }]}
          arquivo="competencias-mais-fortes"
        >
          <BarrasHorizontais
            barras={destaques.maisFortes.map((d) => ({ chave: d.competenciaId, rotulo: d.nome, valor: d.medio }))}
            maximo={4}
            series={[{ nome: "Nível médio comprovado", serie: 1 }]}
            formatar={nivelTexto}
            aoClicar={(id) => setGapAberto(id)}
            vazio="Ainda sem competências comprovadas."
          />
        </CartaoDoGrafico>
        <CartaoDoGrafico
          titulo="Onde o time mais precisa crescer"
          descricao="Maior distância para o esperado pelo modelo de cargo."
          icone={Mountain}
          linhas={destaques.ondeMaisPrecisaCrescer.map((d) => ({ competencia: d.nome, distancia: d.distancia }))}
          colunas={[{ chave: "competencia", rotulo: "Competência" }, { chave: "distancia", rotulo: "Distância" }]}
          arquivo="onde-o-time-mais-precisa-crescer"
        >
          <BarrasHorizontais
            barras={destaques.ondeMaisPrecisaCrescer.map((d) => ({ chave: d.competenciaId, rotulo: d.nome, valor: d.distancia }))}
            maximo={4}
            series={[{ nome: "Distância para o esperado", serie: 1 }]}
            formatar={(n) => n.toLocaleString("pt-BR")}
            aoClicar={(id) => setGapAberto(id)}
            vazio="O time está no nível esperado em todas as competências observadas."
          />
        </CartaoDoGrafico>
      </div>

      <SecaoTitulo letra="D" titulo="Barreiras" descricao="Barreira é obstáculo da empresa (rede, acesso, ambiente fora do ar, outro time, cliente): não indica necessidade de aprendizagem." />
      <div className="grid gap-6">
        <CartaoDoGrafico
          titulo="Barreiras por categoria e tempo travado"
          descricao="Cards por categoria; abaixo, os dias travados (da marcação até a barreira voltar a nenhuma ou o card ser concluído)."
          icone={Construction}
          linhas={p.dados.registros.filter((r) => r.impedimento_registrado || (r.impedimento && r.impedimento !== "nenhum")).map((r) => ({ card: r.card?.chave ?? "", liderado: nomes.get(r.pessoa_id ?? "") ?? "", categoria: r.impedimento_registrado ?? r.impedimento }))}
          colunas={[{ chave: "card", rotulo: "Card" }, { chave: "liderado", rotulo: "Liderado" }, { chave: "categoria", rotulo: "Categoria" }]}
          arquivo="barreiras-por-categoria"
        >
          <ImpedimentosDoTime registros={p.dados.registros.filter((r) => !pessoaId || r.pessoa_id === pessoaId)} liderados={liderados} estado={ativo ? "ativo" : p.estado} />
        </CartaoDoGrafico>
        <CartaoDoGrafico
          titulo="Barreiras abertas agora"
          icone={Construction}
          linhas={abertas.map((a) => ({ card: a.chave, liderado: a.pessoa, categoria: a.categoria, dias: a.dias }))}
          colunas={[{ chave: "card", rotulo: "Card" }, { chave: "liderado", rotulo: "Liderado" }, { chave: "categoria", rotulo: "Categoria" }, { chave: "dias", rotulo: "Dias" }]}
          arquivo="barreiras-abertas"
        >
          {abertas.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum card travado por barreira agora.</p>
          ) : (
            <ul className="divide-y text-sm">
              {abertas.map((a) => (
                <li key={a.chave} className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <span>
                    <a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                      {a.chave}
                      <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                    </a>
                    <span className="text-muted-foreground"> · {a.pessoa} · {a.categoria}</span>
                  </span>
                  <span className="text-muted-foreground">{a.dias} {a.dias === 1 ? "dia" : "dias"}</span>
                </li>
              ))}
            </ul>
          )}
        </CartaoDoGrafico>
      </div>

      <p className="mt-8 text-xs text-muted-foreground">
        Para falar com cada liderado sobre o que aparece aqui, abra a ficha em <Link to="/lider/time" className="text-primary hover:underline">Time</Link>.
      </p>
    </>
  );
}

export default function Desempenho() {
  const time = useMeuTime();
  if (time.isLoading) return <Carregando />;
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
      <CabecalhoPagina titulo="Desempenho" descricao="O time em gráficos: competências, distância para o modelo de cargo, destaques e barreiras. Pessoas sempre em ordem alfabética." />
      {time.data ? <Conteudo time={time.data} /> : <CriarTimeCard />}
    </div>
  );
}
