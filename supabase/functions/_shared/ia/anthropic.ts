// Fornecedor Anthropic (Claude), pago. Fica pronto para quando a equipe
// tiver crédito na Claude Console: IA_FORNECEDOR=anthropic e ANTHROPIC_API_KEY.

import Anthropic from "npm:@anthropic-ai/sdk";
import { ErroHttp } from "../erros.ts";
import { exigirTempo, MENSAGEM_TEMPO_ESGOTADO } from "../prazo.ts";
import type { Fornecedor, PedidoFornecedor, RespostaFornecedor, Tarefa } from "./tipos.ts";

const MODELO: Record<Tarefa, string> = {
  extracao: "claude-haiku-5-5",
  julgamento: "claude-sonnet-5-5",
};

// US$ por milhão de tokens (docs/solucao.md, preços de 5/12/2026).
const PRECOS: Record<string, { entrada: number; saida: number }> = {
  "claude-sonnet-5-5": { entrada: 2, saida: 10 },
  "claude-sonnet-5": { entrada: 2, saida: 10 },
  "claude-haiku-5-5": { entrada: 0.1, saida: 0.5 },
};

export function criarAnthropic(chave: string): Fornecedor {
  const cliente = new Anthropic({ apiKey: chave, timeout: 120_000, maxRetries: 2 });

  return {
    nome: "anthropic",
    usaDadosParaTreino: false,

    async gerar(pedido: PedidoFornecedor): Promise<RespostaFornecedor> {
      const modelo = MODELO[pedido.tarefa];
      const parametros = {
        model: modelo,
        max_tokens: pedido.maxTokens,
        system: pedido.sistema,
        messages: [{ role: "user" as const, content: pedido.mensagem }],
        output_config: { format: { type: "json_schema" as const, schema: pedido.esquema } },
      };

      // Espera só o que a execução ainda permite (prazo.ts); sem novas
      // tentativas automáticas quando o tempo não dá para elas.
      const restante = exigirTempo(20_000);
      const opcoes = { timeout: Math.min(120_000, restante), maxRetries: restante > 90_000 ? 1 : 0 };

      let resposta: Anthropic.Message;
      try {
        resposta = pedido.tarefa === "julgamento"
          // Sonnet 5.5: recusa por engano é refeita pela API num modelo alternativo.
          ? (await cliente.beta.messages.create({
            ...parametros,
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
          } as never, opcoes)) as unknown as Anthropic.Message
          : (await cliente.messages.create(parametros as never, opcoes)) as Anthropic.Message;
      } catch (erro) {
        if (erro instanceof Anthropic.APIConnectionTimeoutError) {
          throw new ErroHttp(504, MENSAGEM_TEMPO_ESGOTADO);
        }
        if (erro instanceof Anthropic.RateLimitError) {
          throw new ErroHttp(429, "A IA está ocupada agora. Tente de novo em alguns minutos.");
        }
        if (erro instanceof Anthropic.APIError) {
          console.error(`anthropic: status ${erro.status}`);
          throw new ErroHttp(502, "A IA não respondeu. Tente de novo em instantes.");
        }
        throw erro;
      }

      const preco = PRECOS[resposta.model] ?? PRECOS[modelo];
      const entrada = resposta.usage.input_tokens ?? 0;
      const saida = resposta.usage.output_tokens ?? 0;

      return {
        texto: resposta.content
          .filter((bloco): bloco is Anthropic.TextBlock => bloco.type === "text")
          .map((bloco) => bloco.text)
          .join(""),
        modelo: resposta.model,
        tokensEntrada: entrada,
        tokensSaida: saida,
        custoUsd: (entrada * preco.entrada + saida * preco.saida) / 1_000_000,
        fim: resposta.stop_reason === "refusal" ? "recusa" : resposta.stop_reason === "max_tokens" ? "limite_tokens" : "ok",
      };
    },
  };
}
