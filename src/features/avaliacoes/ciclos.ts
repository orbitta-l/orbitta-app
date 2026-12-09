// Ciclo de avaliação trimestral (ADR 0015): regras de datas e as seções da
// tela Avaliações do líder. As mesmas datas valem no banco
// (supabase/migrations/20261209200000_ciclos_e_notificacoes.sql).

export const MESES_ENTRE_CICLOS = 3;
export const PRAZO_DIAS = 14;

export type StatusCiclo = "agendado" | "aberto" | "autoavaliacao_feita" | "concluido";

export interface CicloDeAvaliacao {
  pessoa_id: string;
  ciclo: string;
  status: StatusCiclo | string;
  abre_em: string;
  prazo_em: string;
  proxima_em: string | null;
  concluido_em: string | null;
}

function data(iso: string): Date {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** "2026-T4": ano e trimestre em que o ciclo abre. */
export function codigoDoCiclo(abreEm: string): string {
  const d = data(abreEm);
  return `${d.getUTCFullYear()}-T${Math.floor(d.getUTCMonth() / 3) + 1}`;
}

/** Abertura do próximo ciclo: 3 meses depois da conclusão (fim de mês ajusta para o último dia). */
export function proximaAbertura(concluidoEm: string): string {
  const d = data(concluidoEm);
  const alvo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + MESES_ENTRE_CICLOS, 1));
  const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d.getUTCDate(), ultimoDia));
  return iso(alvo);
}

export function prazoDoCiclo(abreEm: string): string {
  const d = data(abreEm);
  d.setUTCDate(d.getUTCDate() + PRAZO_DIAS);
  return iso(d);
}

export type CicloComNome = CicloDeAvaliacao & { nome: string };

/** Seções da tela Avaliações; pessoas em ordem alfabética em cada uma (regra 24). */
export function secoesDosCiclos(ciclos: CicloDeAvaliacao[], nomes: Map<string, string>) {
  const comNome = ciclos
    .filter((c) => nomes.has(c.pessoa_id))
    .map((c) => ({ ...c, nome: nomes.get(c.pessoa_id)! }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return {
    pendentes: comNome.filter((c) => c.status === "autoavaliacao_feita"),
    aguardando: comNome.filter((c) => c.status === "aberto"),
    proximas: comNome.filter((c) => c.status === "agendado"),
    concluidas: comNome.filter((c) => c.status === "concluido"),
  };
}
