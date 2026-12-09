// Avaliações trimestrais do líder (ADR 0015). Leitura pelo RLS (o líder vê os
// ciclos de quem lidera); abrir agora e mudar a data passam por funções do banco
// que conferem se a pessoa é do time do líder.

import { db, garantir } from "@/shared/lib/supabase";
import type { CicloDeAvaliacao } from "./ciclos";

export async function contarPendentes(liderId: string): Promise<number> {
  const r = await db.from("ciclos_avaliacao").select("id", { count: "exact", head: true }).eq("lider_id", liderId).eq("status", "autoavaliacao_feita");
  return r.error ? 0 : r.count ?? 0;
}

/** Ciclo em andamento de cada liderado e o último concluído. */
export async function carregarCiclosDoTime(timeId: string): Promise<CicloDeAvaliacao[]> {
  const linhas = garantir(
    await db
      .from("ciclos_avaliacao")
      .select("pessoa_id, ciclo, status, abre_em, prazo_em, proxima_em, concluido_em")
      .eq("time_id", timeId)
      .order("abre_em", { ascending: false }),
    "Não foi possível carregar os ciclos de avaliação",
  ) as CicloDeAvaliacao[];
  const emAndamento = linhas.filter((c) => c.status !== "concluido");
  const ultimoConcluido = new Map<string, CicloDeAvaliacao>();
  for (const c of linhas) if (c.status === "concluido" && !ultimoConcluido.has(c.pessoa_id)) ultimoConcluido.set(c.pessoa_id, c);
  return [...emAndamento, ...ultimoConcluido.values()];
}

export async function abrirCicloAgora(pessoaId: string): Promise<void> {
  garantir(await db.rpc("abrir_ciclo_agora", { p_pessoa: pessoaId }), "Não foi possível abrir o ciclo");
}

export async function mudarDataDoCiclo(pessoaId: string, data: string): Promise<void> {
  garantir(await db.rpc("mudar_data_do_ciclo", { p_pessoa: pessoaId, p_data: data }), "Não foi possível mudar a data");
}
