// Fornecedor Gemini (Google), plano gratuito, pela REST generateContent v1beta.
// Referência: https://ai.google.dev/api/generate-content (consultada em 5/12/2026).
//
// Atenção (termos do Gemini API): no plano gratuito, o Google usa o conteúdo
// enviado e as respostas para melhorar os produtos, e pessoas podem ler o
// conteúdo. Por isso este fornecedor declara usaDadosParaTreino = true e o
// módulo de IA recusa pedidos com dados pessoais quando ele está ativo.

import { ErroHttp } from "../erros.ts";
import { exigirTempo } from "../prazo.ts";
import type { Fornecedor, PedidoFornecedor, RespostaFornecedor, Tarefa } from "./tipos.ts";

const URL_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// Modelos gratuitos em 5/12/2026; dá para trocar pelos segredos sem novo deploy.
const MODELO_PADRAO: Record<Tarefa, string> = {
  extracao: "gemini-3.5-flash-lite",
  julgamento: "gemini-3.8-flash",
};
const NIVEL_RACIOCINIO: Record<Tarefa, string> = { extracao: "LOW", julgamento: "MEDIUM" };
const NIVEL_PEDIDO: Record<NonNullable<PedidoFornecedor["raciocinio"]>, string> = { baixo: "LOW", medio: "MEDIUM" };
/** Menos que isso de tempo restante não vale começar uma chamada à IA. */
const MINIMO_PARA_CHAMAR_MS = 20_000;

const MOTIVOS_RECUSA = new Set([
  "SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "LANGUAGE", "OTHER",
]);

interface RespostaGemini {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
  promptFeedback?: { blockReason?: string };
  modelVersion?: string;
}

function modeloDa(tarefa: Tarefa): string {
  const variavel = tarefa === "extracao" ? "GEMINI_MODELO_EXTRACAO" : "GEMINI_MODELO_JULGAMENTO";
  return Deno.env.get(variavel) || MODELO_PADRAO[tarefa];
}

/** Corpo do pedido. Na forma simples, sem esquema nem raciocínio, para modelos que não aceitam esses campos. */
function corpo(pedido: PedidoFornecedor, simples: boolean) {
  const sistema = simples
    ? `${pedido.sistema}\n\nResponda só com um JSON que siga exatamente este JSON Schema:\n${JSON.stringify(pedido.esquema)}`
    : pedido.sistema;
  return {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: "user", parts: [{ text: pedido.mensagem }] }],
    generationConfig: {
      maxOutputTokens: pedido.maxTokens,
      responseMimeType: "application/json",
      ...(simples ? {} : {
        responseJsonSchema: pedido.esquema,
        thinkingConfig: {
          thinkingLevel: pedido.raciocinio ? NIVEL_PEDIDO[pedido.raciocinio] : NIVEL_RACIOCINIO[pedido.tarefa],
        },
      }),
    },
  };
}

async function chamar(modelo: string, chave: string, dados: unknown): Promise<Response> {
  // Espera só o que a execução ainda permite (prazo.ts), para responder com
  // mensagem clara em vez de ser cortada pelo Supabase.
  const restante = exigirTempo(MINIMO_PARA_CHAMAR_MS);
  return await fetch(`${URL_BASE}/${encodeURIComponent(modelo)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
    body: JSON.stringify(dados),
    signal: AbortSignal.timeout(Math.min(120_000, restante)),
  });
}

const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms));

export function criarGemini(chave: string): Fornecedor {
  return {
    nome: "gemini",
    usaDadosParaTreino: true,

    async gerar(pedido: PedidoFornecedor): Promise<RespostaFornecedor> {
      const modelo = modeloDa(pedido.tarefa);
      let simples = false;
      let resposta: Response | null = null;

      // Até 3 tentativas: nova tentativa em 429 e 5xx; em 400, uma tentativa
      // na forma simples (sem esquema e sem nível de raciocínio).
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        try {
          resposta = await chamar(modelo, chave, corpo(pedido, simples));
        } catch (erro) {
          if (erro instanceof ErroHttp) throw erro; // sem tempo para outra tentativa
          resposta = null; // tempo esgotado ou rede
        }
        if (resposta?.ok) break;

        const status = resposta?.status ?? 0;
        if (status === 400 && !simples) {
          console.error(`gemini: 400 com esquema; tentando a forma simples`);
          simples = true;
          continue;
        }
        if (status === 401 || status === 403) {
          throw new ErroHttp(503, "A chave do Gemini é inválida ou não tem acesso a este modelo.");
        }
        if (status === 429 || status >= 500 || status === 0) {
          await esperar(1500 * (tentativa + 1));
          continue;
        }
        break;
      }

      if (!resposta?.ok) {
        const status = resposta?.status ?? 0;
        console.error(`gemini: falha ${status}`);
        if (status === 429) {
          throw new ErroHttp(429, "O limite gratuito da IA foi atingido. Tente de novo em alguns minutos ou amanhã.");
        }
        throw new ErroHttp(502, "A IA não respondeu. Tente de novo em instantes.");
      }

      const dados = (await resposta.json()) as RespostaGemini;
      const uso = dados.usageMetadata ?? {};
      const candidato = dados.candidates?.[0];
      const texto = (candidato?.content?.parts ?? [])
        .filter((parte) => !parte.thought && typeof parte.text === "string")
        .map((parte) => parte.text)
        .join("");

      let fim: RespostaFornecedor["fim"] = "ok";
      if (dados.promptFeedback?.blockReason || MOTIVOS_RECUSA.has(candidato?.finishReason ?? "")) fim = "recusa";
      else if (candidato?.finishReason === "MAX_TOKENS") fim = "limite_tokens";

      return {
        texto,
        modelo: dados.modelVersion ?? modelo,
        tokensEntrada: uso.promptTokenCount ?? 0,
        tokensSaida: (uso.candidatesTokenCount ?? 0) + (uso.thoughtsTokenCount ?? 0),
        custoUsd: 0, // plano gratuito
        fim,
      };
    },
  };
}
