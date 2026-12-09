// Registro do card (RF03, RF04, RF06, RF15; ADR 0014). Regras em código, sem
// banco: o que o conector guarda de cada card do Jira, quem pode registrar, a
// validação do que chega da tela Meus cards, a linha gravada (sem o texto
// bruto da dificuldade), o período da barreira e as evidências do registro.
// TypeScript puro: roda nas Edge Functions (Deno) e nos testes (Vitest).

import { FORCA } from "./maturidade.ts";
import { competenciasDaTecnologia, normalizarTecnologia, type CompetenciaParaLigar, type TecnologiaCatalogo } from "./tecnologias.ts";
import { normalizar } from "./texto.ts";

// ---------------------------------------------------------------- Quadro

export type StatusCard = "a_fazer" | "em_andamento" | "concluido";

/** Campos pedidos ao Jira: chave (sempre vem), título, status, responsável e datas. Nunca a descrição. */
export const CAMPOS_DO_CARD = "summary,status,assignee,updated,resolutiondate,statuscategorychangedate";

export interface CardJira {
  key: string;
  fields: {
    summary?: string;
    status?: { statusCategory?: { key?: string } } | null;
    updated?: string;
    resolutiondate?: string | null;
    statuscategorychangedate?: string | null;
    assignee?: { accountId: string; displayName?: string; emailAddress?: string } | null;
    // Outros campos podem vir na resposta; nenhum é lido.
    [campo: string]: unknown;
  };
}

/** statusCategory do Jira (new, indeterminate, done): vale para qualquer fluxo de colunas. */
export function statusDoJira(categoria: string | null | undefined): StatusCard {
  if (categoria === "done") return "concluido";
  if (categoria === "indeterminate") return "em_andamento";
  return "a_fazer";
}

function dataIso(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Linha de `cards` a partir do card do Jira: chave, link, título, responsável e status. */
export function cardDoJira(
  card: CardJira,
  contexto: { base: string; empresaId: string; timeId: string; responsavelId: string | null },
) {
  const status = statusDoJira(card.fields.status?.statusCategory?.key);
  return {
    empresa_id: contexto.empresaId,
    time_id: contexto.timeId,
    chave_externa: card.key,
    url: `${contexto.base}/browse/${card.key}`,
    titulo: (card.fields.summary ?? "").trim().slice(0, 300) || card.key,
    status,
    concluido_em: status === "concluido" ? dataIso(card.fields.resolutiondate) ?? dataIso(card.fields.statuscategorychangedate) ?? dataIso(card.fields.updated) : null,
    responsavel_id: contexto.responsavelId,
    atualizado_na_origem: dataIso(card.fields.updated),
  };
}

// ---------------------------------------------------------------- Registro

export type Impedimento =
  | "nenhum"
  | "rede_infraestrutura"
  | "acesso_permissao"
  | "ambiente_fora_do_ar"
  | "dependencia_outro_time"
  | "cliente_fornecedor"
  | "outro";

export const IMPEDIMENTOS: Impedimento[] = [
  "nenhum",
  "rede_infraestrutura",
  "acesso_permissao",
  "ambiente_fora_do_ar",
  "dependencia_outro_time",
  "cliente_fornecedor",
  "outro",
];

export const ROTULO_IMPEDIMENTO: Record<Exclude<Impedimento, "nenhum">, string> = {
  rede_infraestrutura: "Rede ou infraestrutura",
  acesso_permissao: "Acesso ou permissão",
  ambiente_fora_do_ar: "Ambiente ou ferramenta fora do ar",
  dependencia_outro_time: "Dependência de outro time",
  cliente_fornecedor: "Cliente ou fornecedor",
  outro: "Outro",
};

/** Dificuldade a partir da qual o texto vai ao extrator e o registro pode formar desafio. */
export const DIFICULDADE_ALTA = 4;

/** Só o responsável pelo card registra nele. */
export function podeRegistrar(card: { responsavel_id: string | null }, pessoaId: string): boolean {
  return !!card.responsavel_id && card.responsavel_id === pessoaId;
}

export interface EntradaRegistro {
  tecnologias: string[];
  dificuldade: number;
  /** Vai só para o extrator (RF05); nunca é gravado. */
  textoDificuldade: string | null;
  impedimento: Impedimento;
  impedimentoOutro: string | null;
  ajudas: string[];
}

export class ErroDeRegistro extends Error {}

function textoCurto(valor: unknown, max: number): string | null {
  if (typeof valor !== "string") return null;
  const t = valor.trim();
  return t ? t.slice(0, max) : null;
}

/** Confere e limpa o que chega da tela. Erro com mensagem para a pessoa quando algo não serve. */
export function validarEntrada(corpo: unknown, contexto: { pessoaId: string; colegas: string[] }): EntradaRegistro {
  const c = (corpo ?? {}) as Record<string, unknown>;

  const tecnologias = Array.isArray(c.tecnologias)
    ? [...new Set(c.tecnologias.filter((t): t is string => typeof t === "string").map((t) => t.trim()).filter(Boolean))].slice(0, 10)
    : [];
  if (!tecnologias.length) throw new ErroDeRegistro("Escolha ao menos uma tecnologia usada no card.");

  const dificuldade = Number(c.dificuldade);
  if (!Number.isInteger(dificuldade) || dificuldade < 1 || dificuldade > 5) {
    throw new ErroDeRegistro("A dificuldade vai de 1 a 5.");
  }

  const impedimento = c.impedimento as Impedimento;
  if (!IMPEDIMENTOS.includes(impedimento)) throw new ErroDeRegistro("Escolha uma barreira da lista ou \"nenhuma\".");
  const impedimentoOutro = impedimento === "outro" ? textoCurto(c.impedimentoOutro, 120) : null;
  if (impedimento === "outro" && !impedimentoOutro) throw new ErroDeRegistro("Conte em poucas palavras qual foi a barreira.");

  const colegas = new Set(contexto.colegas);
  const ajudas = Array.isArray(c.ajudas)
    ? [...new Set(c.ajudas.filter((a): a is string => typeof a === "string" && a !== contexto.pessoaId))]
    : [];
  if (ajudas.some((a) => !colegas.has(a))) throw new ErroDeRegistro("A ajuda só pode ser de colegas do seu time.");

  return {
    tecnologias,
    dificuldade,
    textoDificuldade: dificuldade >= DIFICULDADE_ALTA ? textoCurto(c.textoDificuldade, 300) : null,
    impedimento,
    impedimentoOutro,
    ajudas,
  };
}

/** Nomes do catálogo ("reactjs" vira "React"); desconhecidas ficam como foram escritas. */
export function tecnologiasNormalizadas(tecnologias: string[], catalogo: TecnologiaCatalogo[]): string[] {
  return [...new Set(tecnologias.map((t) => normalizarTecnologia(t, catalogo).nome))];
}

// ---------------------------------------------------------------- Barreira (RF15)

export interface PeriodoBarreira {
  /** Categoria do último período de barreira; fica depois que a barreira volta para "nenhuma". */
  impedimento_registrado: string | null;
  impedimento_desde: string | null;
  impedimento_ate: string | null;
}

const SEM_PERIODO: PeriodoBarreira = { impedimento_registrado: null, impedimento_desde: null, impedimento_ate: null };

/**
 * Tempo travado: da marcação da barreira até ela voltar para "nenhuma" ou o
 * card ser concluído. Marcada só depois de o card concluir, a categoria conta,
 * mas o tempo fica sem medida.
 */
export function periodoDaBarreira(
  anterior: PeriodoBarreira | null,
  novo: Impedimento,
  agora: Date,
  cardConcluidoEm: string | null,
): PeriodoBarreira {
  const antes = anterior ?? SEM_PERIODO;
  const aberto = !!antes.impedimento_desde && !antes.impedimento_ate;

  if (novo === "nenhum") {
    return aberto ? { ...antes, impedimento_ate: agora.toISOString() } : { ...antes };
  }
  if (aberto) return { ...antes, impedimento_registrado: novo };
  if (cardConcluidoEm) return { impedimento_registrado: novo, impedimento_desde: null, impedimento_ate: null };
  return { impedimento_registrado: novo, impedimento_desde: agora.toISOString(), impedimento_ate: null };
}

/** Na sincronização: card concluído fecha a barreira que ainda estava aberta. */
export function fecharPeriodoNaConclusao<T extends PeriodoBarreira>(periodo: T, concluidoEm: string): T {
  if (periodo.impedimento_desde && !periodo.impedimento_ate) return { ...periodo, impedimento_ate: concluidoEm };
  return periodo;
}

export function tempoTravadoMs(periodo: PeriodoBarreira, agora: Date): number | null {
  if (!periodo.impedimento_desde) return null;
  const fim = periodo.impedimento_ate ? new Date(periodo.impedimento_ate) : agora;
  return Math.max(0, fim.getTime() - new Date(periodo.impedimento_desde).getTime());
}

// ---------------------------------------------------------------- Linha gravada

/** Linha de `registros_card`: o que foi respondido, com o tema no lugar do texto bruto. */
export function linhaDoRegistro(p: {
  entrada: EntradaRegistro;
  catalogo: TecnologiaCatalogo[];
  tema: string | null;
  periodo: PeriodoBarreira;
  card: { id: string; time_id: string; empresa_id: string };
  pessoaId: string;
  agora: Date;
}) {
  return {
    empresa_id: p.card.empresa_id,
    card_id: p.card.id,
    time_id: p.card.time_id,
    pessoa_id: p.pessoaId,
    tecnologias: tecnologiasNormalizadas(p.entrada.tecnologias, p.catalogo),
    dificuldade: p.entrada.dificuldade,
    tema_dificuldade: p.entrada.dificuldade >= DIFICULDADE_ALTA ? p.tema : null,
    impedimento: p.entrada.impedimento,
    impedimento_outro: p.entrada.impedimentoOutro,
    ...p.periodo,
    ajudas: p.entrada.ajudas,
    atualizado_em: p.agora.toISOString(),
  };
}

// ---------------------------------------------------------------- Evidências (RF06)

export interface CompetenciaDoModeloParaLigar extends CompetenciaParaLigar {
  tipo: "tecnica" | "comportamental";
}

const TERMOS_COLABORACAO = ["colabora", "trabalho em equipe", "cooperac", "ajuda", "apoio ao time"];

/** Competência comportamental de colaboração no modelo de quem ajudou, se houver. */
export function competenciaDeColaboracao(competencias: CompetenciaDoModeloParaLigar[]): string | null {
  const achada = competencias.find((c) => c.tipo === "comportamental" && TERMOS_COLABORACAO.some((t) => normalizar(c.nome).includes(t)));
  return achada?.id ?? null;
}

/**
 * Evidências de um registro: para quem registrou, uma por competência ligada
 * a cada tecnologia (sem competência no modelo, fica a tecnologia); para cada
 * colega que ajudou, uma evidência positiva de colaboração. A dificuldade não
 * entra: nunca reduz nada (regra 6).
 */
export function evidenciasDoRegistro(p: {
  empresaId: string;
  autorId: string;
  card: { id: string; url: string; chave: string };
  tecnologias: string[];
  catalogo: TecnologiaCatalogo[];
  competenciasDoAutor: CompetenciaDoModeloParaLigar[];
  ajudas: { pessoaId: string; competencias: CompetenciaDoModeloParaLigar[] }[];
  dificuldade?: number;
}) {
  const origem = { empresa_id: p.empresaId, origem_tipo: "card" as const, origem_id: p.card.id, url_origem: p.card.url };

  const doAutor = p.tecnologias.flatMap((tec) => {
    const doCatalogo = p.catalogo.find((t) => t.nome === tec);
    const ligadas = doCatalogo ? competenciasDaTecnologia(doCatalogo, p.competenciasDoAutor) : [];
    return (ligadas.length ? ligadas : [null]).map((competencia_id) => ({
      ...origem,
      pessoa_id: p.autorId,
      competencia_id,
      tecnologia: tec as string | null,
      tipo: "card" as "card" | "ajuda",
      forca: FORCA.card,
      descricao: `${tec} no card ${p.card.chave}`,
    }));
  });

  const deQuemAjudou = p.ajudas.map((a) => ({
    ...origem,
    pessoa_id: a.pessoaId,
    competencia_id: competenciaDeColaboracao(a.competencias),
    tecnologia: null as string | null,
    tipo: "ajuda" as "card" | "ajuda",
    forca: FORCA.ajuda,
    descricao: `Ajudou um colega no card ${p.card.chave}`,
  }));

  return [...doAutor, ...deQuemAjudou];
}

// ---------------------------------------------------------------- Mensagem

/** Fechamento do fluxo: acolhedor, sem julgamento. */
export function mensagemFinal(desafiosNovos: string[]): string {
  if (!desafiosNovos.length) return "Registro salvo.";
  const lista = desafiosNovos.length === 1
    ? desafiosNovos[0]
    : `${desafiosNovos.slice(0, -1).join(", ")} e ${desafiosNovos[desafiosNovos.length - 1]}`;
  return `Registro salvo. Sua trilha ganhou uma rota sobre ${lista}.`;
}
