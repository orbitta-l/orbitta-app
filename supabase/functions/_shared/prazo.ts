// Tempo de vida da execução. No plano gratuito, o Supabase encerra cada
// execução de Edge Function 150 s depois que ela liga, mesmo no meio de um
// pedido; aí o site recebe um 546 sem mensagem. Quem espera a IA consulta o
// tempo restante para desistir antes e devolver uma mensagem clara.

import { ErroHttp } from "./erros.ts";

const LIGOU_EM = Date.now();
const LIMITE_MS = Number(Deno.env.get("LIMITE_EXECUCAO_MS")) || 150_000;
/** Folga para gravar o registro de uso e responder antes do corte. */
const FOLGA_MS = 10_000;

export const MENSAGEM_TEMPO_ESGOTADO =
  "A IA demorou mais que o tempo limite do servidor (2 minutos e meio). Tente de novo em seguida.";

/** Milissegundos que ainda dá para esperar nesta execução. */
export function tempoRestanteMs(): number {
  return LIMITE_MS - FOLGA_MS - (Date.now() - LIGOU_EM);
}

/** Lança 504 com mensagem clara se não sobra ao menos `minimoMs` para esperar. */
export function exigirTempo(minimoMs: number): number {
  const restante = tempoRestanteMs();
  if (restante < minimoMs) throw new ErroHttp(504, MENSAGEM_TEMPO_ESGOTADO);
  return restante;
}
