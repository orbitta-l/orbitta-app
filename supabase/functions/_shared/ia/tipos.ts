// Contrato comum dos fornecedores de IA. As Edge Functions só conhecem
// gerarJson (../ia.ts); cada fornecedor implementa este contrato.

export type Tarefa = "extracao" | "julgamento";

export interface PedidoFornecedor {
  tarefa: Tarefa;
  sistema: string;
  mensagem: string;
  esquema: Record<string, unknown>;
  maxTokens: number;
  /** Quanto o modelo raciocina antes de responder; "baixo" responde mais rápido. */
  raciocinio?: "baixo" | "medio";
}

export interface RespostaFornecedor {
  /** Texto devolvido pelo modelo (o JSON ainda como texto). */
  texto: string;
  modelo: string;
  tokensEntrada: number;
  tokensSaida: number;
  custoUsd: number;
  fim: "ok" | "recusa" | "limite_tokens";
}

export interface Fornecedor {
  nome: string;
  /** Verdadeiro se o fornecedor pode usar o conteúdo enviado para treinar ou melhorar produtos. */
  usaDadosParaTreino: boolean;
  gerar(pedido: PedidoFornecedor): Promise<RespostaFornecedor>;
}
