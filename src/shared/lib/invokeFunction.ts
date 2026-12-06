// Caminho único do site para as Edge Functions: tempo limite, renovação da
// sessão vencida e uma mensagem específica para cada falha (RNF03).

import { supabase } from "@/lib/supabaseClient";
import { ErroSessaoExpirada, mensagemPorStatus } from "./erros";

const TEMPO_PADRAO_MS = 30_000;
/**
 * Funções que chamam a IA podem levar até o limite do servidor (150 s). O site
 * espera um pouco mais, para receber a mensagem do próprio servidor.
 */
export const TEMPO_IA_MS = 165_000;

type Resultado = Awaited<ReturnType<typeof supabase.functions.invoke>>;

/** Status HTTP da falha; 0 quando nem chegou ao servidor (rede). */
function statusDo(erro: unknown): number {
  const resposta = (erro as { context?: unknown }).context;
  return resposta instanceof Response ? resposta.status : 0;
}

async function mensagemDoServidor(erro: unknown): Promise<string | null> {
  const resposta = (erro as { context?: unknown }).context;
  if (!(resposta instanceof Response)) return null;
  try {
    const corpo = await resposta.clone().json();
    if (typeof corpo?.error === "string") return corpo.error;
  } catch {
    // resposta sem JSON (ex.: 546 do Supabase): a mensagem sai pelo status
  }
  return null;
}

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
  const chamar = () =>
    Promise.race([supabase.functions.invoke(nome, { body: corpo, method: "POST" }), expirou]) as Promise<Resultado>;

  try {
    let { data, error } = await chamar();

    // Sessão vencida: renova uma vez e tenta de novo, sem a pessoa perceber.
    if (error && statusDo(error) === 401) {
      const renovacao = await supabase.auth.refreshSession();
      if (renovacao.error || !renovacao.data.session) throw new ErroSessaoExpirada();
      ({ data, error } = await chamar());
    }

    if (error) {
      const status = statusDo(error);
      if (status === 401) throw new ErroSessaoExpirada();
      throw new Error(mensagemPorStatus(status, await mensagemDoServidor(error)));
    }
    return data as T;
  } finally {
    clearTimeout(temporizador);
  }
}
