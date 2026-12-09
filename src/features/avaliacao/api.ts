// Primeira avaliação (docs/plano-implementacao.md, seção 6): autoavaliação
// técnica do liderado e avaliação comportamental do líder, pelas Edge Functions.

import { invocarFuncao, TEMPO_IA_MS } from "@/shared/lib/invokeFunction";

export type Nivel = "M1" | "M2" | "M3" | "M4";
export type Regua = Record<Nivel, string>;

export interface CompetenciaAutoavaliada {
  id: string;
  nome: string;
  descricao: string | null;
  regua: Regua;
}

export interface CompetenciaDoCargo extends CompetenciaAutoavaliada {
  especializacao: string | null;
  categoria: string | null;
}

export interface EspecializacaoDoCatalogo {
  id: string;
  nome: string;
  descricao: string | null;
  competencias: CompetenciaAutoavaliada[];
}

export interface CategoriaDoCatalogo {
  id: string;
  nome: string;
  descricao: string | null;
  especializacoes: EspecializacaoDoCatalogo[];
}

/** nivel null = "não conheço". */
export interface Declaracao {
  competencia_id: string;
  nivel: Nivel | null;
}

export interface Autoavaliacao {
  status: "pendente" | "concluida";
  concluida_em: string | null;
  cargo: string;
  do_cargo: CompetenciaDoCargo[];
  categorias: CategoriaDoCatalogo[];
  respostas: Declaracao[];
  quero_aprender: string[];
}

export const carregarAutoavaliacao = () => invocarFuncao<Autoavaliacao>("autoavaliacao", { acao: "carregar" });

export interface EnvioAutoavaliacao {
  respostas: Declaracao[];
  quero_aprender: string[];
}

export const enviarAutoavaliacao = (envio: EnvioAutoavaliacao) =>
  invocarFuncao<{ ok: true; declaradas: number; quero_aprender: number }>("autoavaliacao", { acao: "enviar", ...envio });

export interface CompetenciaComportamental {
  id: string;
  nome: string;
  especializacao: string | null;
  peso: number;
  rubrica: Partial<Record<Nivel, string>>;
}

export interface DadosComportamental {
  liderado: { id: string; nome: string; vinculo: "estagiario" | "efetivo" | null; cargo: string };
  competencias: CompetenciaComportamental[];
  /** A autoavaliação é só técnica: aqui vem só se foi enviada e quantos níveis declarou. */
  autoavaliacao: { status: string; declaradas: number };
  /** Ciclo trimestral em andamento (ADR 0015). */
  ciclo?: string;
  /** Autoavaliação técnica deste ciclo e do anterior, só para leitura do líder. */
  tecnica?: {
    atual: { ciclo: string; status: string; respostas: { competencia: string; nivel: Nivel | null }[] } | null;
    anterior: { ciclo: string; status: string; respostas: { competencia: string; nivel: Nivel | null }[] } | null;
  };
  avaliacao: {
    id: string;
    status: "pendente" | "concluida";
    notas: { competencia_id: string; nivel: Nivel | null }[];
    concluida_em: string | null;
  } | null;
}

export const carregarComportamental = (pessoaId: string) =>
  invocarFuncao<DadosComportamental>("avaliacao-comportamental", { acao: "carregar", pessoa_id: pessoaId });

export const concluirComportamental = (pessoaId: string, notas: { competencia_id: string; nivel: Nivel | null }[], comentario = "") =>
  invocarFuncao<{ ok: true; primeira_avaliacao_concluida: boolean }>("avaliacao-comportamental", {
    acao: "concluir",
    pessoa_id: pessoaId,
    notas,
    comentario,
  });

/** Rascunho da IA a partir dos registros de ajuda (RF10): o líder revisa antes de concluir. */
export const sugerirComportamental = (pessoaId: string) =>
  invocarFuncao<{ notas: { competencia_id: string; nivel: Nivel | null; motivo: string }[]; ajudas: number }>(
    "avaliacao-comportamental",
    { acao: "sugerir", pessoa_id: pessoaId },
    TEMPO_IA_MS,
  );
