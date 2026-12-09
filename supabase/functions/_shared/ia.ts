// Módulo único de IA (CLAUDE.md, "Módulo único de IA"). Toda chamada à IA
// passa por aqui: saída em JSON pelo esquema, filtro de emojis e registro em
// uso_ia (modelo, tokens, custo, sem conteúdo).
//
// Fornecedor: Gemini, plano gratuito (ADR 0007). Todos os dados do MVP são
// fictícios, então não há trava de dados pessoais.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ErroHttp } from "./erros.ts";
import { removerEmojis } from "./dominio/texto.ts";
import { criarGemini, modeloDa } from "./ia/gemini.ts";
import type { Fornecedor, Tarefa } from "./ia/tipos.ts";

export type { Tarefa } from "./ia/tipos.ts";

/** Nome do modelo que vai atender a tarefa, para a tela mostrar antes de gerar. */
export function modeloPrevisto(tarefa: Tarefa): string {
  return `gemini/${modeloDa(tarefa)}`;
}

interface PedidoJson {
  admin: SupabaseClient;
  empresaId: string;
  /** Nome da funcionalidade para o registro de uso (ex.: "gerar-modelo-cargo"). */
  funcionalidade: string;
  /** "extracao": texto livre curto (modelo leve); "julgamento": o resto. */
  tarefa: Tarefa;
  sistema: string;
  mensagem: string;
  esquema: Record<string, unknown>;
  maxTokens?: number;
  /** Quanto o modelo raciocina; "baixo" responde mais rápido (padrão: o da tarefa). */
  raciocinio?: "baixo" | "medio";
}

function fornecedor(): Fornecedor {
  const chave = Deno.env.get("GEMINI_API_KEY");
  if (!chave) throw new ErroHttp(503, "A IA ainda não está configurada. Falta a GEMINI_API_KEY.");
  return criarGemini(chave);
}

/** Faz uma chamada à IA e devolve o JSON da resposta, já sem emojis. */
export async function gerarJson(pedido: PedidoJson): Promise<unknown> {
  return (await gerarJsonComModelo(pedido)).dados;
}

/** Como gerarJson, mas devolve também o modelo que respondeu (ex.: "gemini/gemini-3.8-flash"). */
export async function gerarJsonComModelo(pedido: PedidoJson): Promise<{ dados: unknown; modelo: string }> {
  const ia = fornecedor();
  const resposta = await ia.gerar({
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
    modelo: `${ia.nome}/${resposta.modelo}`,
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
    return { dados: removerEmojis(JSON.parse(resposta.texto)), modelo: `${ia.nome}/${resposta.modelo}` };
  } catch {
    throw new ErroHttp(502, "A resposta da IA veio num formato inesperado. Tente de novo.");
  }
}
