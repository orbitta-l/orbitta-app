// Trilha do liderado (RF18 a RF20). Leitura pelo RLS (pode_ver(pessoa, 'trilha'):
// a própria pessoa e o líder do time); as mudanças passam pela Edge Function "trilha".

import { db, garantir } from "@/shared/lib/supabase";
import { invocarFuncao } from "@/shared/lib/invokeFunction";

export type Passo = "entender" | "praticar" | "aplicar" | "comprovar";
export type StatusEtapa = "ativa" | "comprovada" | "pausada" | "ajuste_pedido";
export type OrigemEtapa = "barreira" | "necessidade" | "interesse";

export const PASSOS: { id: Passo; rotulo: string }[] = [
  { id: "entender", rotulo: "Entender" },
  { id: "praticar", rotulo: "Praticar" },
  { id: "aplicar", rotulo: "Aplicar" },
  { id: "comprovar", rotulo: "Comprovar" },
];

export const ROTULO_ORIGEM: Record<OrigemEtapa, string> = {
  // No banco a origem ainda se chama "barreira"; na tela é "desafio" (ADR 0011).
  barreira: "Desafio",
  necessidade: "Necessidade do time",
  interesse: "Interesse seu",
};

export interface Conteudo {
  titulo: string;
  fornecedor: string;
  url: string;
  tipo: string;
  duracao_min: number | null;
}

export interface EtapaDaTrilha {
  id: string;
  tecnologia: string;
  objetivo: string;
  origem: OrigemEtapa;
  status: StatusEtapa;
  passo: Passo;
  passos: Record<Passo, string>;
  prioridade: number;
  ajuste_motivo: string | null;
  criado_em: string;
  comprovada_em: string | null;
  conteudo: Conteudo | null;
  /** Link do card que comprovou a etapa. */
  prova: string | null;
}

export interface Trilha {
  etapas: EtapaDaTrilha[];
  /** Conquistas: desafios superados pela própria pessoa (tabela barreiras, ADR 0011). */
  barreirasSuperadas: number;
}

export async function carregarTrilha(pessoaId: string): Promise<Trilha> {
  const [etapas, barreiras] = await Promise.all([
    db
      .from("etapas")
      .select(
        "id, tecnologia, objetivo, origem, status, passo, passos, prioridade, ajuste_motivo, criado_em, comprovada_em, conteudos(titulo, fornecedor, url, tipo, duracao_min), comprovacoes(url_prova, status)",
      )
      .eq("pessoa_id", pessoaId)
      .order("prioridade")
      .order("criado_em"),
    db.from("barreiras").select("id", { count: "exact", head: true }).eq("pessoa_id", pessoaId).eq("status", "superada"),
  ]);
  const linhas = garantir(etapas, "Não foi possível carregar a trilha");
  garantir({ data: true, error: barreiras.error }, "Não foi possível carregar as conquistas");

  return {
    barreirasSuperadas: barreiras.count ?? 0,
    etapas: linhas.map((l) => {
      const { conteudos, comprovacoes, ...resto } = l as typeof l & {
        conteudos: Conteudo | null;
        comprovacoes: { url_prova: string | null; status: string }[];
      };
      return {
        ...(resto as unknown as Omit<EtapaDaTrilha, "conteudo" | "prova">),
        conteudo: conteudos,
        prova: comprovacoes.find((c) => c.status === "aprovada")?.url_prova ?? null,
      };
    }),
  };
}

export interface ResultadoMontagem {
  etapas_novas: number;
  etapas_comprovadas: number;
  barreiras_superadas: number;
}

export const montarTrilha = () => invocarFuncao<ResultadoMontagem>("trilha", { acao: "montar" });

export type AcaoEtapa = "avancar" | "pausar" | "retomar" | "pedir-ajuste";

export const agirNaEtapa = (acao: AcaoEtapa, etapaId: string, motivo?: string) =>
  invocarFuncao<{ ok: true }>("trilha", { acao, etapa_id: etapaId, motivo });

export const responderAjuste = (etapaId: string, manter: boolean) =>
  invocarFuncao<unknown>("trilha", { acao: "responder-ajuste", etapa_id: etapaId, manter });
