// Início do líder técnico (/lider; RF24, ADR 0015), em duas colunas.
// Principal: o copiloto em destaque (pergunta e sugestões, que abrem o painel
// lateral do copiloto) e um resumo do desempenho do time em abas.
// Lateral: cartão do time com 3 números (contagens, nunca porcentagem), lista
// de pessoas em abas (Para hoje, Em atenção, Sem registro) e a semana com os
// prazos dos ciclos de avaliação. No celular, uma coluna, com a lateral depois.

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, CalendarDays, ChartColumn, ExternalLink } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Carregando, ErroCarregamento } from "@/shared/ui/Pagina";
import { CabecalhoEspacial } from "@/shared/ui/CabecalhoEspacial";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";
import { useTemaEscuro } from "@/shared/ui/useTemaEscuro";
import { paletaGrafico } from "@/features/painel/estado";
import { CriarTimeCard } from "@/features/time/components/CriarTimeCard";
import { useMeuTime } from "@/features/time/hooks";
import { AvatarDaPessoa } from "@/shared/ui/AvatarDaPessoa";
import { useFotosPorPessoa } from "@/features/perfil/hooks";
import { useCiclosDoTime } from "@/features/avaliacoes/hooks";
import { carregarParaHoje } from "@/features/copiloto/api";
import { SUGESTOES, saudacao } from "@/features/copiloto/copiloto";
import { useCopiloto } from "@/features/copiloto/CopilotoProvider";
import { CampoPergunta } from "@/features/copiloto/components/CampoPergunta";
import { useDesempenhoDoTime } from "@/features/desempenho/hooks";
import { barreirasAbertas, destaquesDoTime, etapasPorMes, gapsDoTime } from "@/features/desempenho/desempenho";
import { BarrasHorizontais, COR_SERIE } from "@/features/desempenho/components/CartaoDoGrafico";
import { BarrasDeitadas, FiltroSegmentado } from "../components/GraficosFiltraveis";
import { concluidosSemRegistro } from "../painel";
import { abaMaisPopulada, numerosDoTime, pessoasEmAtencao, pessoasSemRegistro, semanaDosCiclos, type PessoaDaLista } from "../inicioLider";

type Desempenho = ReturnType<typeof useDesempenhoDoTime>;

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const rotuloDoMes = (chave: string) => `${MESES[Number(chave.slice(5, 7)) - 1]}/${chave.slice(2, 4)}`;
const ANEL = ["nada ainda", "M1", "M2", "M3", "M4"];
const nivelTexto = (n: number) => (n ? `${ANEL[Math.round(n)] ?? ""} (${n.toLocaleString("pt-BR")})` : "nada ainda");

// ---------------------------------------------------------------- coluna principal

function CopilotoEmDestaque({ nome }: { nome: string }) {
  const { abrir } = useCopiloto();
  return (
    <CabecalhoEspacial compacto saudacao={`${saudacao(new Date(), nome)},`} titulo="O que você quer saber do seu time?">
      <CampoPergunta variante="claro" className="w-full" aoEnviar={(p) => abrir(p)} />
      <ul className="flex flex-wrap gap-2" aria-label="Sugestões de pergunta">
        {SUGESTOES.map((s) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => abrir(s)}
              className="rounded-full border border-tema-texto/30 px-3 py-1.5 text-left text-sm text-tema-texto outline-none transition-colors duration-200 hover:bg-tema-texto/10 focus-visible:ring-2 focus-visible:ring-marca-cobre"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>
    </CabecalhoEspacial>
  );
}

type AbaDesempenho = "competencias" | "destaques" | "etapas" | "barreiras";
const ABAS: { valor: AbaDesempenho; rotulo: string }[] = [
  { valor: "competencias", rotulo: "Competências" },
  { valor: "destaques", rotulo: "Destaques" },
  { valor: "etapas", rotulo: "Etapas" },
  { valor: "barreiras", rotulo: "Barreiras" },
];
const pessoas = (n: number) => `${n} ${n === 1 ? "pessoa" : "pessoas"}`;

function DesempenhoResumido({ desempenho }: { desempenho: Desempenho }) {
  const { painel: p, liderados, extra } = desempenho;
  const [escolhida, setAba] = useState<AbaDesempenho | null>(null);
  const reduzido = useMovimentoReduzido();
  const cores = paletaGrafico("ativo", useTemaEscuro());
  const agora = useMemo(() => new Date(), []);

  const dados = useMemo(() => {
    const nomes = new Map(liderados.map((l) => [l.id, l.nome]));
    const { linhas } = gapsDoTime(extra.data?.pessoas ?? []);
    const etapas = etapasPorMes(
      (extra.data?.etapas ?? []).filter((e) => e.status === "comprovada" && e.comprovada_em).map((e) => e.comprovada_em!),
      6,
      agora,
    ).map((e) => ({ ...e, rotulo: rotuloDoMes(e.mes) }));
    const competencias = (p.dados?.competenciasDoTime ?? [])
      .filter((i) => i.tipo === "tecnica" && i.comprovaram + i.declararam > 0)
      .map((i) => ({ rotulo: i.nome, comprovaram: i.comprovaram, declararam: i.declararam }));
    return { competencias, destaques: destaquesDoTime(linhas), etapas, abertas: barreirasAbertas(extra.data?.barreiras ?? [], nomes, agora) };
  }, [extra.data, p.dados, liderados, agora]);

  // Abre na aba com mais dados; o líder troca quando quiser.
  const aba =
    escolhida ??
    abaMaisPopulada<AbaDesempenho>([
      ["competencias", dados.competencias.length],
      ["destaques", dados.destaques.maisFortes.length + dados.destaques.ondeMaisPrecisaCrescer.length],
      ["etapas", dados.etapas.reduce((s, e) => s + e.etapas, 0)],
      ["barreiras", dados.abertas.length],
    ]);

  return (
    <section aria-labelledby="titulo-desempenho" className="rounded-3xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="titulo-desempenho" className="flex items-center gap-2 font-subtitulo text-xl">
            <ChartColumn className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
            Desempenho do time
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Um resumo; os filtros e as tabelas estão no Desempenho.</p>
        </div>
        <FiltroSegmentado<AbaDesempenho>
          rotulo="Mostrar"
          valor={aba}
          opcoes={ABAS}
          aoMudar={setAba}
        />
      </div>

      <div className="mt-5 min-h-[240px]">
        {p.carregando || extra.isLoading ? (
          <Carregando texto="Montando o desempenho do time..." />
        ) : extra.error ? (
          <ErroCarregamento erro={extra.error} tentarDeNovo={() => void extra.refetch()} />
        ) : aba === "competencias" ? (
          dados.competencias.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">As competências aparecem quando o time registrar cards ou fizer a autoavaliação.</p>
          ) : (
            <div>
              <p className="mb-3 text-sm text-muted-foreground">Competências técnicas: quantas pessoas comprovaram com trabalho e quantas só declararam.</p>
              <ul className="mb-4 flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Legenda">
                <li className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COR_SERIE[1] }} aria-hidden="true" />
                  Comprovaram com trabalho
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COR_SERIE[2] }} aria-hidden="true" />
                  Declararam na autoavaliação
                </li>
              </ul>
              <BarrasDeitadas
                dados={dados.competencias}
                series={[
                  { chave: "comprovaram", nome: "Comprovaram com trabalho", serie: 1 },
                  { chave: "declararam", nome: "Declararam na autoavaliação", serie: 2 },
                ]}
                estado={p.estado}
                formatar={pessoas}
                limite={8}
              />
            </div>
          )
        ) : aba === "destaques" ? (
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-medium">Mais fortes</h3>
              <BarrasHorizontais
                barras={dados.destaques.maisFortes.map((d) => ({ chave: d.competenciaId, rotulo: d.nome, valor: d.medio }))}
                maximo={4}
                series={[{ nome: "Nível médio comprovado", serie: 1 }]}
                formatar={nivelTexto}
                vazio="Ainda sem competências comprovadas."
              />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium">Onde mais precisa crescer</h3>
              <BarrasHorizontais
                barras={dados.destaques.ondeMaisPrecisaCrescer.map((d) => ({ chave: d.competenciaId, rotulo: d.nome, valor: d.distancia }))}
                maximo={4}
                series={[{ nome: "Distância para o esperado", serie: 1 }]}
                vazio="O time está no nível esperado em todas as competências observadas."
              />
            </div>
          </div>
        ) : aba === "etapas" ? (
          <figure>
            <figcaption className="mb-2 text-sm text-muted-foreground">Etapas de trilha comprovadas no trabalho, por mês, nos últimos 6 meses.</figcaption>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dados.etapas} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" vertical={false} stroke={cores.grade} />
                  <XAxis dataKey="rotulo" tickLine={false} axisLine={{ stroke: cores.grade }} tick={{ fontSize: 12, fill: cores.textoSuave }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: cores.textoSuave }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, color: "hsl(var(--card-foreground))" }} cursor={{ stroke: cores.grade }} />
                  <Line type="monotone" dataKey="etapas" name="Etapas comprovadas" stroke={COR_SERIE[1]} strokeWidth={2} dot={{ r: 4 }} isAnimationActive={!reduzido} animationDuration={300} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </figure>
        ) : dados.abertas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Nenhum card travado por barreira agora.</p>
        ) : (
          <ul className="divide-y text-sm">
            {dados.abertas.map((a) => (
              <li key={a.chave} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
                <span className="min-w-0">
                  <a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    {a.chave}
                    <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                  </a>
                  <span className="text-muted-foreground"> · {a.pessoa} · {a.categoria}</span>
                </span>
                <span className="text-muted-foreground">
                  {a.dias} {a.dias === 1 ? "dia" : "dias"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link to="/lider/desempenho" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-marca-cobre">
        Ver desempenho completo
        <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </Link>
    </section>
  );
}

// ---------------------------------------------------------------- coluna lateral

function Numero({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div className="min-w-0 text-center">
      <p className="font-titulo text-2xl leading-none">{valor}</p>
      <p className="mt-1.5 text-xs leading-tight text-marca-nevoa">{rotulo}</p>
    </div>
  );
}

function CartaoDoTime({ time, lider, desempenho }: { time: { nome: string }; lider: string; desempenho: Desempenho }) {
  const n = numerosDoTime({
    liderados: desempenho.liderados,
    barreiras: desempenho.painel.dados?.barreiras ?? [],
    etapas: desempenho.extra.data?.etapas ?? [],
    hoje: new Date(),
  });
  return (
    <section aria-labelledby="titulo-time" className="relative overflow-hidden rounded-3xl bg-marca-noite p-5 text-white shadow-sm">
      <svg viewBox="0 0 120 120" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40" aria-hidden="true" focusable="false">
        <circle cx="60" cy="60" r="28" fill="none" stroke="#CFD0CE" strokeOpacity="0.18" strokeWidth="0.8" />
        <circle cx="60" cy="60" r="48" fill="none" stroke="#CFD0CE" strokeOpacity="0.1" strokeWidth="0.8" strokeDasharray="2 5" />
        <circle cx="60" cy="60" r="6" fill="#E09F7D" />
        <circle cx="88" cy="60" r="2.4" fill="#FFFFFF" />
      </svg>
      <p className="text-xs uppercase tracking-wider text-marca-nevoa">Seu time</p>
      <h2 id="titulo-time" className="mt-1 truncate font-subtitulo text-2xl">{time.nome}</h2>
      <p className="truncate text-sm text-marca-nevoa">Líder técnico: {lider}</p>
      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
        <Numero valor={n.liderados} rotulo={n.liderados === 1 ? "liderado" : "liderados"} />
        <Numero valor={n.desafiosAbertos} rotulo={n.desafiosAbertos === 1 ? "desafio aberto" : "desafios abertos"} />
        <Numero valor={n.etapasNoTrimestre} rotulo="etapas no trimestre" />
      </div>
    </section>
  );
}

type AbaLista = "hoje" | "atencao" | "registro";

function LinhaDePessoa({ pessoa, foto }: { pessoa: PessoaDaLista; foto: string | null }) {
  return (
    <li>
      <Link
        to={`/lider/time/${pessoa.id}`}
        className="flex items-center gap-3 rounded-xl px-2 py-2.5 outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-marca-cobre"
      >
        <AvatarDaPessoa nome={pessoa.nome} foto={foto} className="h-9 w-9 rounded-full bg-primary" classeDasIniciais="text-xs text-primary-foreground" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{pessoa.nome}</span>
          <span className="block text-xs text-muted-foreground">{pessoa.motivo}</span>
        </span>
        <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold" aria-hidden="true">
          {pessoa.numero}
        </span>
      </Link>
    </li>
  );
}

function ListaDoTime({ timeId, desempenho }: { timeId: string; desempenho: Desempenho }) {
  const [aba, setAba] = useState<AbaLista>("hoje");
  const { liderados, painel } = desempenho;
  const fotoDe = useFotosPorPessoa(liderados);
  const paraHoje = useQuery({
    queryKey: ["lider", "para-hoje", timeId, liderados.length],
    queryFn: () => carregarParaHoje(liderados.map((l) => ({ id: l.id, nome: l.nome }))),
    enabled: liderados.length > 0,
  });

  const listas = useMemo(() => {
    const registros = painel.dados?.registros ?? [];
    const comPessoa = registros.filter((r): r is typeof r & { pessoa_id: string } => !!r.pessoa_id);
    return {
      atencao: pessoasEmAtencao(liderados, painel.dados?.barreiras ?? [], registros),
      registro: pessoasSemRegistro(liderados, concluidosSemRegistro(painel.dados?.cards ?? [], comPessoa)),
    };
  }, [liderados, painel.dados]);

  const hoje = paraHoje.data ?? [];
  const vazio = { hoje: "Nada pendente para hoje.", atencao: "Ninguém com desafio aberto ou barreira agora.", registro: "Todos os cards concluídos têm registro." }[aba];

  return (
    <section aria-label="Pessoas do time" className="rounded-3xl border bg-card p-4 shadow-sm">
      <FiltroSegmentado<AbaLista>
        rotulo="Lista"
        valor={aba}
        opcoes={[
          { valor: "hoje", rotulo: `Para hoje (${hoje.length})` },
          { valor: "atencao", rotulo: `Em atenção (${listas.atencao.length})` },
          { valor: "registro", rotulo: `Sem registro (${listas.registro.length})` },
        ]}
        aoMudar={setAba}
      />
      <div className="mt-3">
        {aba === "hoje" ? (
          paraHoje.isLoading ? (
            <Carregando />
          ) : hoje.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">{vazio}</p>
          ) : (
            <ul className="space-y-1">
              {hoje.map((i) => (
                <li key={i.chave}>
                  <Link
                    to={i.link}
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-sm outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-marca-cobre"
                  >
                    <span className="min-w-0">{i.texto}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : listas[aba].length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">{vazio}</p>
        ) : (
          <ul className="space-y-1">
            {listas[aba].map((pessoa) => (
              <LinhaDePessoa key={pessoa.id} pessoa={pessoa} foto={fotoDe(pessoa.id)} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function SemanaDoLider({ timeId, liderados }: { timeId: string; liderados: { id: string; nome: string }[] }) {
  const ciclos = useCiclosDoTime(timeId);
  const semana = useMemo(() => semanaDosCiclos(ciclos.data ?? [], new Map(liderados.map((l) => [l.id, l.nome])), new Date()), [ciclos.data, liderados]);
  const inicial = semana.find((d) => d.hoje)?.chave ?? semana.find((d) => d.eventos.length)?.chave ?? semana[0].chave;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const dia = semana.find((d) => d.chave === (escolhido ?? inicial))!;

  return (
    <section aria-labelledby="titulo-semana" className="rounded-3xl border bg-card p-4 shadow-sm">
      <h2 id="titulo-semana" className="flex items-center gap-2 font-subtitulo text-lg">
        <CalendarDays className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
        Semana
      </h2>
      <div role="group" aria-label="Dias da semana" className="mt-3 grid grid-cols-5 gap-1.5">
        {semana.map((d) => {
          const ativo = d.chave === dia.chave;
          return (
            <button
              key={d.chave}
              type="button"
              aria-pressed={ativo}
              aria-label={`${d.rotulo} ${d.dia}${d.hoje ? ", hoje" : ""}${d.eventos.length ? `, ${d.eventos.length} ${d.eventos.length === 1 ? "prazo" : "prazos"}` : ""}`}
              onClick={() => setEscolhido(d.chave)}
              className={cn(
                "relative flex flex-col items-center rounded-2xl py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
                ativo ? "bg-primary text-primary-foreground" : "hover:bg-secondary/60",
                d.hoje && !ativo && "border border-primary",
              )}
            >
              <span className={cn("text-xs", ativo ? "text-primary-foreground/80" : "text-muted-foreground")}>{d.rotulo}</span>
              <span className="font-semibold">{d.dia}</span>
              <span className={cn("mt-1 h-1.5 w-1.5 rounded-full", d.eventos.length ? "bg-marca-cobre" : "bg-transparent")} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="mt-3 min-h-12 text-sm">
        {dia.eventos.length === 0 ? (
          <p className="text-muted-foreground">Nenhum prazo de avaliação neste dia.</p>
        ) : (
          <ul className="space-y-1.5">
            {dia.eventos.map((e) => (
              <li key={e.pessoaId + e.texto} className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-marca-cobre" aria-hidden="true" />
                <span>{e.texto}</span>
              </li>
            ))}
          </ul>
        )}
        <Link to="/lider/avaliacoes" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-marca-cobre">
          Ver avaliações
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- tela

function Conteudo({ time, lider }: { time: { id: string; nome: string }; lider: string }) {
  const desempenho = useDesempenhoDoTime(time.id);
  if (desempenho.painel.erro) return <ErroCarregamento erro={desempenho.painel.erro} tentarDeNovo={desempenho.painel.tentarDeNovo} />;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-6">
        <CopilotoEmDestaque nome={lider} />
        <DesempenhoResumido desempenho={desempenho} />
      </div>
      <aside aria-label="Seu time" className="min-w-0 space-y-6">
        <CartaoDoTime time={time} lider={lider} desempenho={desempenho} />
        <ListaDoTime timeId={time.id} desempenho={desempenho} />
        <SemanaDoLider timeId={time.id} liderados={desempenho.liderados} />
      </aside>
    </div>
  );
}

export default function InicioLider() {
  const { pessoa } = useAuth();
  const time = useMeuTime();

  if (time.isLoading) return <Carregando />;
  if (!time.data) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-8">
        <CriarTimeCard />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <Conteudo time={time.data} lider={pessoa?.nome ?? ""} />
    </div>
  );
}
