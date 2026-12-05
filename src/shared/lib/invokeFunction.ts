// Caminho único do site para as Edge Functions: tempo limite e a mensagem de
// erro que a função devolveu (campo "error"), pronta para a tela (RNF03).

import { supabase } from "@/lib/supabaseClient";

const TEMPO_PADRAO_MS = 30_000;
/** Funções que chamam a IA podem levar até cerca de 2 minutos. */
export const TEMPO_IA_MS = 150_000;

export async function invocarFuncao<T>(
  nome: string,
  corpo: Record<string, unknown> = {},
  tempoLimiteMs = TEMPO_PADRAO_MS,
): Promise<T> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const expirou = new Promise<never>((_, rejeitar) => {
    temporizador = setTimeout(
      () => rejeitar(new Error("O servidor demorou para responder. Tente de novo em instantes.")),
      tempoLimiteMs,
    );
  });

  try {
    const { data, error } = await Promise.race([
      supabase.functions.invoke(nome, { body: corpo, method: "POST" }),
      expirou,
    ]);
    if (error) throw new Error(await mensagemDoErro(error));
    return data as T;
  } finally {
    clearTimeout(temporizador);
  }
}

async function mensagemDoErro(erro: unknown): Promise<string> {
  const resposta = (erro as { context?: Response }).context;
  if (resposta && typeof resposta.json === "function") {
    try {
      const corpo = await resposta.clone().json();
      if (typeof corpo?.error === "string") return corpo.error;
    } catch {
      // resposta sem JSON: usa a mensagem genérica
    }
  }
  return "Não foi possível concluir a ação. Confira sua conexão e tente de novo.";
}
