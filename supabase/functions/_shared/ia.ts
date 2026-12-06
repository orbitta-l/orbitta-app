// Módulo único de IA (CLAUDE.md, "Módulo único de IA"). Toda chamada à IA
// passa por aqui: escolha do fornecedor, saída em JSON pelo esquema, trava de
// dados pessoais, filtro de emojis e registro em uso_ia (modelo, tokens,
// custo, sem conteúdo pessoal).
//
// Fornecedor pelo segredo IA_FORNECEDOR (ADR 0006):
//   gemini (padrão)  plano gratuito do Google; GEMINI_API_KEY
//   anthropic        Claude, pago; ANTHROPIC_API_KEY

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ErroHttp } from "./erros.ts";
import { removerEmojis } from "./dominio/texto.ts";
import { criarGemini } from "./ia/gemini.ts";
import { criarAnthropic } from "./ia/anthropic.ts";
import type { Fornecedor, Tarefa } from "./ia/tipos.ts";

export type { Tarefa } from "./ia/tipos.ts";

interface PedidoJson {
  admin: SupabaseClient;
  empresaId: string;
  /** Nome da funcionalidade para o registro de uso (ex.: "gerar-modelo-cargo"). */
  funcionalidade: string;
  /** "extracao": texto livre curto (modelo barato); "julgamento": o resto. */
  tarefa: Tarefa;
  sistema: string;
  mensagem: string;
  esquema: Record<string, unknown>;
  /**
   * Verdadeiro se a mensagem leva dados de pessoas (registros do bloco,
   * evidências, avaliações). Esses pedidos nunca vão para um fornecedor que
   * usa os dados para treino (LGPD; CLAUDE.md, regra de minimização).
   */
  contemDadosPessoais: boolean;
  maxTokens?: number;
  /** Quanto o modelo raciocina; "baixo" responde mais rápido (padrão: o da tarefa). */
  raciocinio?: "baixo" | "medio";
}

function fornecedorAtivo(): Fornecedor {
  const nome = (Deno.env.get("IA_FORNECEDOR") ?? "gemini").toLowerCase();
  if (nome === "anthropic") {
    const chave = Deno.env.get("ANTHROPIC_API_KEY");
    if (!chave) throw new ErroHttp(503, "A IA ainda não está configurada. Falta a ANTHROPIC_API_KEY.");
    return criarAnthropic(chave);
  }
  const chave = Deno.env.get("GEMINI_API_KEY");
  if (!chave) throw new ErroHttp(503, "A IA ainda não está configurada. Falta a GEMINI_API_KEY.");
  return criarGemini(chave);
}

/** Faz uma chamada à IA e devolve o JSON da resposta, já sem emojis. */
export async function gerarJson(pedido: PedidoJson): Promise<unknown> {
  const fornecedor = fornecedorAtivo();
  if (pedido.contemDadosPessoais && fornecedor.usaDadosParaTreino) {
    throw new ErroHttp(
      503,
      "Esta função envia dados de pessoas e não pode usar o plano gratuito da IA. Configure um fornecedor pago para usá-la.",
    );
  }

  const resposta = await fornecedor.gerar({
    tarefa: pedido.tarefa,
    sistema: pedido.sistema,
    mensagem: pedido.mensagem,
    esquema: pedido.esquema,
    maxTokens: pedido.maxTokens ?? 16000,
    raciocinio: pedido.raciocinio,
  });

  const { error } = await pedido.admin.from("uso_ia").insert({
    empresa_id: pedido.empresaId,
    funcionalidade: pedido.funcionalidade,
    modelo: `${fornecedor.nome}/${resposta.modelo}`,
    tokens_entrada: resposta.tokensEntrada,
    tokens_saida: resposta.tokensSaida,
    custo_usd: Number(resposta.custoUsd.toFixed(6)),
  });
  // Falha no registro não derruba o pedido; fica no log para a equipe.
  if (error) console.error(`uso_ia: ${error.message}`);

  if (resposta.fim === "recusa") {
    throw new ErroHttp(422, "A IA não conseguiu processar este pedido. Revise o conteúdo e tente de novo.");
  }
  if (resposta.fim === "limite_tokens") {
    throw new ErroHttp(502, "A resposta da IA ficou incompleta. Tente com menos documentos ou um cargo por vez.");
  }

  try {
    return removerEmojis(JSON.parse(resposta.texto));
  } catch {
    throw new ErroHttp(502, "A resposta da IA veio num formato inesperado. Tente de novo.");
  }
}
