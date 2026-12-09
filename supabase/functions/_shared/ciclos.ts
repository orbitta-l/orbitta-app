// Ciclo de avaliação em andamento (ADR 0015). Sem ciclo aberto (antes da
// migração, ou fora do período), vale o ciclo "inicial", o da primeira avaliação.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

export async function cicloAtual(admin: SupabaseClient, pessoaId: string): Promise<string> {
  const { data, error } = await admin
    .from("ciclos_avaliacao")
    .select("ciclo")
    .eq("pessoa_id", pessoaId)
    .in("status", ["aberto", "autoavaliacao_feita"])
    .order("abre_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  return error || !data ? "inicial" : (data.ciclo as string);
}
