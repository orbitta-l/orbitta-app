// Cliente do Supabase tipado com o esquema novo. Use este nas features novas
// (src/features); o cliente sem tipo de src/lib/supabaseClient.ts continua
// servindo às telas antigas até a virada. É a mesma instância (uma sessão só).

import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import type { Database } from "./database.types";
import { ehErroDeSessao, ErroSessaoExpirada } from "./erros";

export const db = supabase as unknown as SupabaseClient<Database>;

export type Tabela<Nome extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][Nome]["Row"];

type ResultadoSupabase<T> = { data: T | null; error: { message: string; code?: string } | null };

function lancarSeErro(resultado: ResultadoSupabase<unknown>, mensagem: string): void {
  if (resultado.error) {
    console.error(`${mensagem}: ${resultado.error.message}`);
    if (ehErroDeSessao(resultado.error)) throw new ErroSessaoExpirada();
    throw new Error(resultado.error.code === "42501" ? "Você não tem acesso a esta ação." : mensagem);
  }
}

/** Lança o erro do Supabase como Error com mensagem para a tela; sem erro, o dado existe. */
export function garantir<R extends ResultadoSupabase<unknown>>(resultado: R, mensagem: string): NonNullable<R["data"]> {
  lancarSeErro(resultado, mensagem);
  return resultado.data as NonNullable<R["data"]>;
}

/** Como garantir, para consultas que podem não achar nada (maybeSingle). */
export function garantirOpcional<R extends ResultadoSupabase<unknown>>(resultado: R, mensagem: string): R["data"] | null {
  lancarSeErro(resultado, mensagem);
  return resultado.data;
}
