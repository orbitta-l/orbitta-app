// Leituras do painel do líder, da ficha de um liderado e da tela inicial do
// liderado. Todas passam pelo RLS, que chama pode_ver() (matriz do PRD).

import { db, garantir, garantirOpcional } from "@/shared/lib/supabase";
import { invocarFuncao, TEMPO_IA_MS } from "@/shared/lib/invokeFunction";
import {
  type CompetenciaCalculada,
  competenciasDaPessoa,
  type EvidenciaDoMapa,
  type InfoCompetencia,
  mapaDeHabilidades,
  type Nivel,
  type NivelGeral,
} from "./painel";
import type { EvidenciaDoLiderado } from "./graficosDoLiderado";
import type { EtapaDaTrilha } from "./trilhaEspacial";

export interface RegistroDoQuadro {
  id: string;
  pessoa_id: string | null;
  tecnologias: string[];
  dificuldade: number | null;
  tema_dificuldade: string | null;
  card_id: string;
  impedimento: string | null;
  impedimento_outro: string | null;
  impedimento_registrado: string | null;
  impedimento_desde: string | null;
  impedimento_ate: string | null;
  criado_em: string;
  atualizado_em: string;
  card: { chave: string; url: string; titulo: string | null } | null;
}

/** Card do quadro do time (chave, título, responsável e status), para o lembrete de registros. */
export interface CardDoTime {
  id: string;
  responsavel_id: string | null;
  status: string;
}

export interface Barreira {
  id: string;
  escopo: "individual" | "time";
  pessoa_id: string | null;
  tecnologia: string;
  pessoas_afetadas: number | null;
  status: "aberta" | "superada";
}

export interface Maturidade {
  pessoa_id: string;
  nivel: NivelGeral;
  nivel_tecnico: NivelGeral;
  nivel_comportamental: NivelGeral;
  prontidao_pct: number;
  por_competencia: CompetenciaCalculada[];
  calculado_em: string;
}

export interface Sincronizacao {
  inicio: string;
  fim: string | null;
  cards_lidos: number;
  status: "rodando" | "concluida" | "erro";
}

const SELECAO_REGISTRO =
  "id, pessoa_id, card_id, tecnologias, dificuldade, tema_dificuldade, impedimento, impedimento_outro, impedimento_registrado, impedimento_desde, impedimento_ate, criado_em, atualizado_em, cards(chave_externa, url, titulo)";

type LinhaRegistro = Omit<RegistroDoQuadro, "card"> & { cards: { chave_externa: string; url: string; titulo: string | null } | null };

function paraRegistro(l: LinhaRegistro): RegistroDoQuadro {
  const { cards, ...resto } = l;
  return { ...resto, card: cards ? { chave: cards.chave_externa, url: cards.url, titulo: cards.titulo } : null };
}

const SELECAO_COMPETENCIA = "id, nome, tipo, especializacoes(nome, categorias(nome))";

interface LinhaCompetencia {
  id: string;
  nome: string;
  tipo: "tecnica" | "comportamental";
  especializacoes: { nome: string; categorias: { nome: string } | null } | null;
}

/** Nome, tipo, categoria e especialização de cada competência, para os filtros dos gráficos. */
function infoDasCompetencias(linhas: LinhaCompetencia[]): Map<string, InfoCompetencia> {
  return new Map(
    linhas.map((c) => [
      c.id,
      { nome: c.nome, tipo: c.tipo, categoria: c.especializacoes?.categorias?.nome ?? null, especializacao: c.especializacoes?.nome ?? null },
    ]),
  );
}

export async function carregarPainel(timeId: string, lideradoIds: string[]) {
  const ids = lideradoIds.length ? lideradoIds : ["00000000-0000-0000-0000-000000000000"];
  const [autos, comps, maturidades, registros, barreiras, sinc, evidencias, competencias, cards] = await Promise.all([
    db.from("autoavaliacoes").select("pessoa_id, status").eq("ciclo", "inicial").in("pessoa_id", ids),
    db.from("avaliacoes_comportamentais").select("pessoa_id, status").eq("ciclo", "inicial").in("pessoa_id", ids),
    db
      .from("maturidade_calculos")
      .select("pessoa_id, nivel, nivel_tecnico, nivel_comportamental, prontidao_pct, por_competencia, calculado_em")
      .in("pessoa_id", ids)
      .order("calculado_em", { ascending: false }),
    db.from("registros_card").select(SELECAO_REGISTRO).eq("time_id", timeId).order("atualizado_em", { ascending: false }),
    db.from("barreiras").select("id, escopo, pessoa_id, tecnologia, pessoas_afetadas, status").eq("time_id", timeId),
    db
      .from("sincronizacoes")
      .select("inicio, fim, cards_lidos, status")
      .eq("time_id", timeId)
      .order("inicio", { ascending: false })
      .limit(1)
      .maybeSingle(),
    // Competências do time: o que foi declarado (autoavaliação) e o que foi comprovado.
    db
      .from("evidencias")
      .select("pessoa_id, competencia_id, tipo, forca, nivel")
      .in("pessoa_id", ids)
      .not("competencia_id", "is", null),
    db.from("competencias").select(SELECAO_COMPETENCIA),
    db.from("cards").select("id, responsavel_id, status").eq("time_id", timeId),
  ]);
  const listaMaturidades = garantir(maturidades, "Não foi possível carregar a maturidade") as unknown as Maturidade[];
  return {
    autoavaliacoes: garantir(autos, "Não foi possível carregar as autoavaliações"),
    comportamentais: garantir(comps, "Não foi possível carregar as avaliações comportamentais"),
    maturidades: listaMaturidades,
    registros: (garantir(registros, "Não foi possível carregar os registros dos cards") as unknown as LinhaRegistro[]).map(paraRegistro),
    barreiras: garantir(barreiras, "Não foi possível carregar as barreiras") as Barreira[],
    ultimaSincronizacao: garantirOpcional(sinc, "Não foi possível carregar a sincronização") as Sincronizacao | null,
    cards: garantir(cards, "Não foi possível carregar os cards do time") as CardDoTime[],
    competenciasDoTime: mapaDeHabilidades(
      garantir(evidencias, "Não foi possível carregar as evidências") as EvidenciaDoMapa[],
      infoDasCompetencias(garantir(competencias, "Não foi possível carregar as competências") as unknown as LinhaCompetencia[]),
    ),
  };
}

export type DadosPainel = Awaited<ReturnType<typeof carregarPainel>>;

export interface ResultadoSincronizacao {
  cards_lidos: number;
  concluidos: number;
  sem_responsavel: number;
  barreiras_fechadas: number;
  etapas_novas: number;
  etapas_comprovadas: number;
  barreiras_superadas: number;
  completa: boolean;
}

export const sincronizarJira = (completa = false) =>
  invocarFuncao<ResultadoSincronizacao>("sincronizar-jira", { completa }, TEMPO_IA_MS);

export interface Evidencia {
  id: string;
  competencia_id: string | null;
  tecnologia: string | null;
  tipo: string;
  forca: number;
  nivel: Nivel | null;
  descricao: string;
  url_origem: string | null;
  criado_em: string;
}

export async function carregarFicha(pessoaId: string) {
  const [pessoa, maturidade, evidencias, registros, barreiras] = await Promise.all([
    db.from("pessoas").select("id, nome, email, vinculo, foto_path, cargos(nome)").eq("id", pessoaId).maybeSingle(),
    db
      .from("maturidade_calculos")
      .select("pessoa_id, nivel, nivel_tecnico, nivel_comportamental, prontidao_pct, por_competencia, calculado_em")
      .eq("pessoa_id", pessoaId)
      .order("calculado_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from("evidencias")
      .select("id, competencia_id, tecnologia, tipo, forca, nivel, descricao, url_origem, criado_em")
      .eq("pessoa_id", pessoaId)
      .order("criado_em", { ascending: false }),
    db.from("registros_card").select(SELECAO_REGISTRO).eq("pessoa_id", pessoaId).order("atualizado_em", { ascending: false }),
    db.from("barreiras").select("id, escopo, pessoa_id, tecnologia, pessoas_afetadas, status").eq("pessoa_id", pessoaId),
  ]);
  const dadosPessoa = garantirOpcional(pessoa, "Não foi possível carregar o liderado");
  if (!dadosPessoa) throw new Error("Liderado não encontrado no seu time.");
  const mat = garantirOpcional(maturidade, "Não foi possível carregar a maturidade") as unknown as Maturidade | null;
  const listaEvidencias = garantir(evidencias, "Não foi possível carregar as evidências") as Evidencia[];
  const ids = [
    ...new Set([...(mat?.por_competencia ?? []).map((c) => c.competenciaId), ...listaEvidencias.flatMap((e) => (e.competencia_id ? [e.competencia_id] : []))]),
  ];
  const info = ids.length
    ? infoDasCompetencias(
        garantir(await db.from("competencias").select(SELECAO_COMPETENCIA).in("id", ids), "Não foi possível carregar as competências") as unknown as LinhaCompetencia[],
      )
    : new Map<string, InfoCompetencia>();
  return {
    pessoa: { ...dadosPessoa, cargo: (dadosPessoa.cargos as { nome: string } | null)?.nome ?? null },
    maturidade: mat,
    competencias: competenciasDaPessoa(mat?.por_competencia ?? [], listaEvidencias, info),
    evidencias: listaEvidencias,
    registros: (garantir(registros, "Não foi possível carregar os registros") as unknown as LinhaRegistro[]).map(paraRegistro),
    barreiras: garantir(barreiras, "Não foi possível carregar as barreiras") as Barreira[],
  };
}

export type FichaLiderado = Awaited<ReturnType<typeof carregarFicha>>;

/** Tela inicial do liderado: só o que é dele (sem números de maturidade, regra 11). */
export async function carregarMinhaEstrela(pessoaId: string) {
  const [auto, evidencias, registros, barreiras, etapas] = await Promise.all([
    db.from("autoavaliacoes").select("status").eq("pessoa_id", pessoaId).eq("ciclo", "inicial").maybeSingle(),
    db
      .from("evidencias")
      .select("id, competencia_id, tecnologia, tipo, forca, nivel, descricao, url_origem, criado_em, competencias(nome, especializacoes(nome))")
      .eq("pessoa_id", pessoaId)
      .neq("tipo", "autoavaliacao")
      .order("criado_em", { ascending: false }),
    db.from("registros_card").select(SELECAO_REGISTRO).eq("pessoa_id", pessoaId).order("criado_em", { ascending: false }),
    db.from("barreiras").select("id, escopo, pessoa_id, tecnologia, pessoas_afetadas, status").eq("pessoa_id", pessoaId),
    db.from("etapas").select("id, tecnologia, status, passo, prioridade, comprovada_em, criado_em").eq("pessoa_id", pessoaId),
  ]);
  return {
    autoavaliacaoConcluida: garantirOpcional(auto, "Não foi possível carregar a sua autoavaliação")?.status === "concluida",
    evidencias: garantir(evidencias, "Não foi possível carregar as suas evidências") as unknown as EvidenciaDoLiderado[],
    registros: (garantir(registros, "Não foi possível carregar os seus cards") as unknown as LinhaRegistro[]).map(paraRegistro),
    barreiras: garantir(barreiras, "Não foi possível carregar as suas rotas") as Barreira[],
    etapas: garantir(etapas, "Não foi possível carregar a sua trilha") as EtapaDaTrilha[],
  };
}
