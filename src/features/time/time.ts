// Time do líder (ADR 0015): selo do ciclo de avaliação, tarefas ativas e a
// comparação de perfis (RF23). Pessoas sempre em ordem alfabética, nunca do
// melhor para o pior (regra 24); só o líder vê.

import type { CompetenciaDaPessoa } from "@/features/painel/painel";

export type SeloDoCiclo = "Em dia" | "Pendente" | "Atrasada";

/** Sem ciclo aberto: em dia. Aberto: pendente até o prazo e atrasada depois. */
export function seloDoCiclo(ciclo: { status: string; prazo_em: string } | null, hoje: Date): SeloDoCiclo {
  if (!ciclo || !["aberto", "autoavaliacao_feita"].includes(ciclo.status)) return "Em dia";
  const fimDoPrazo = new Date(`${ciclo.prazo_em}T23:59:59`);
  return hoje.getTime() > fimDoPrazo.getTime() ? "Atrasada" : "Pendente";
}

export interface TarefaAtiva {
  id: string;
  chave: string;
  url: string;
  titulo: string;
  tecnologias: string[];
}

/** Cards em andamento da pessoa e quantos concluídos estão sem registro (lembrete, não nota). */
export function tarefasAtivas(
  pessoaId: string,
  cards: { id: string; chave_externa: string; url: string; titulo: string | null; status: string; responsavel_id: string | null }[],
  registros: { card_id: string; pessoa_id: string; tecnologias: string[] }[],
): { emAndamento: TarefaAtiva[]; concluidosSemRegistro: number } {
  const registro = new Map(registros.filter((r) => r.pessoa_id === pessoaId).map((r) => [r.card_id, r]));
  const daPessoa = cards.filter((c) => c.responsavel_id === pessoaId);
  return {
    emAndamento: daPessoa
      .filter((c) => c.status === "em_andamento")
      .sort((a, b) => a.chave_externa.localeCompare(b.chave_externa, "pt-BR", { numeric: true }))
      .map((c) => ({ id: c.id, chave: c.chave_externa, url: c.url, titulo: c.titulo ?? c.chave_externa, tecnologias: registro.get(c.id)?.tecnologias ?? [] })),
    concluidosSemRegistro: daPessoa.filter((c) => c.status === "concluido" && !registro.has(c.id)).length,
  };
}

// ---------------------------------------------------------------- Comparação (RF23)

export const MINIMO_COMPARACAO = 2;
export const MAXIMO_COMPARACAO = 4;

export function selecaoValida(ids: string[], doTime: string[]): boolean {
  const time = new Set(doTime);
  const unicos = [...new Set(ids)];
  return unicos.length >= MINIMO_COMPARACAO && unicos.length <= MAXIMO_COMPARACAO && unicos.every((id) => time.has(id));
}

export interface FiltrosDaComparacao {
  tipo?: "tecnica" | "comportamental";
  categoria?: string;
  especializacao?: string;
}

const NIVEL = { M1: 1, M2: 2, M3: 3, M4: 4 } as const;

export function linhasDaComparacao(
  entrada: { id: string; nome: string; competencias: CompetenciaDaPessoa[] }[],
  filtros: FiltrosDaComparacao,
) {
  const pessoas = [...entrada].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const porId = new Map<string, CompetenciaDaPessoa>();
  for (const p of pessoas) for (const c of p.competencias) if (!porId.has(c.competenciaId)) porId.set(c.competenciaId, c);

  const competencias = [...porId.values()]
    .filter((c) => (!filtros.tipo || c.tipo === filtros.tipo) && (!filtros.categoria || c.categoria === filtros.categoria) && (!filtros.especializacao || c.especializacao === filtros.especializacao))
    .sort((a, b) => (a.categoria ?? "").localeCompare(b.categoria ?? "", "pt-BR") || a.nome.localeCompare(b.nome, "pt-BR"))
    .map((c) => ({
      id: c.competenciaId,
      nome: c.nome,
      tipo: c.tipo,
      categoria: c.categoria,
      especializacao: c.especializacao,
      niveis: Object.fromEntries(
        pessoas.map((p) => {
          const daPessoa = p.competencias.find((x) => x.competenciaId === c.competenciaId);
          return [p.id, daPessoa?.comprovado ? NIVEL[daPessoa.comprovado] : 0];
        }),
      ) as Record<string, number>,
    }));

  return { pessoas: pessoas.map(({ id, nome }) => ({ id, nome })), competencias };
}

/** Até 2 séries por radar (identidade visual): 2 pessoas sobrepostas; 3 ou 4, um radar por pessoa. */
export function gruposDeRadar(ids: string[]): string[][] {
  return ids.length <= 2 ? [ids] : ids.map((id) => [id]);
}
