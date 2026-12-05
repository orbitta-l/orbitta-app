// Leitura dos documentos do RH (RI02): a IA propõe missão, valores e cargos
// reais, cada item com o trecho de origem. Nada é gravado aqui: a proposta
// volta para o RH conferir e confirmar na tela.

import { ESQUEMA_FONTE, type ContextoFontes, type Fonte, filtrarFontes } from "./fontes.ts";
import { normalizar } from "./texto.ts";

export interface ItemTexto {
  texto: string;
  fontes: Fonte[];
}

export interface CargoProposto {
  nome: string;
  nivel_ordem: number;
  area: string | null;
  cbo_codigo: string | null;
  descricao: string;
  fontes: Fonte[];
}

export interface PropostaDocumentos {
  missao: ItemTexto | null;
  valores: ItemTexto | null;
  cargos: CargoProposto[];
}

/**
 * Limpa a proposta da IA: tira itens sem trecho de origem real, CBO fora da
 * lista de referências e cargos repetidos. Devolve avisos do que foi removido.
 */
export function validarProposta(bruto: unknown, contexto: ContextoFontes): { proposta: PropostaDocumentos; avisos: string[] } {
  const avisos: string[] = [];
  const entrada = (bruto ?? {}) as Partial<PropostaDocumentos>;

  const limparItem = (item: ItemTexto | null | undefined, rotulo: string): ItemTexto | null => {
    if (!item?.texto?.trim()) return null;
    const { validas } = filtrarFontes(item.fontes ?? [], contexto);
    if (validas.length === 0) {
      avisos.push(`${rotulo} removida: o trecho citado não foi encontrado nos documentos`);
      return null;
    }
    return { texto: item.texto.trim(), fontes: validas };
  };

  const cargos: CargoProposto[] = [];
  const vistos = new Set<string>();
  for (const cargo of entrada.cargos ?? []) {
    const nome = cargo?.nome?.trim();
    if (!nome || vistos.has(normalizar(nome))) continue;

    const { validas } = filtrarFontes(cargo.fontes ?? [], contexto);
    if (!validas.some((f) => f.tipo === "documento")) {
      avisos.push(`cargo ${nome} removido: não foi encontrado nos documentos`);
      continue;
    }

    let cbo = cargo.cbo_codigo?.trim() || null;
    if (cbo && !contexto.codigosCbo.has(cbo)) {
      avisos.push(`cargo ${nome}: CBO ${cbo} não está nas referências; escolha na lista`);
      cbo = null;
    }

    vistos.add(normalizar(nome));
    cargos.push({
      nome,
      nivel_ordem: Number.isInteger(cargo.nivel_ordem) && cargo.nivel_ordem > 0 ? cargo.nivel_ordem : cargos.length + 1,
      area: cargo.area?.trim() || null,
      cbo_codigo: cbo,
      descricao: (cargo.descricao ?? "").trim(),
      fontes: validas,
    });
  }

  return {
    proposta: {
      missao: limparItem(entrada.missao, "Missão"),
      valores: limparItem(entrada.valores, "Valores"),
      cargos: cargos.sort((a, b) => a.nivel_ordem - b.nivel_ordem),
    },
    avisos,
  };
}

const ESQUEMA_ITEM_TEXTO = {
  anyOf: [
    {
      type: "object",
      properties: { texto: { type: "string" }, fontes: { type: "array", items: ESQUEMA_FONTE } },
      required: ["texto", "fontes"],
      additionalProperties: false,
    },
    { type: "null" },
  ],
} as const;

/** Esquema JSON da resposta da IA (saída estruturada). */
export const ESQUEMA_PROPOSTA = {
  type: "object",
  properties: {
    missao: ESQUEMA_ITEM_TEXTO,
    valores: ESQUEMA_ITEM_TEXTO,
    cargos: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nome: { type: "string" },
          nivel_ordem: { type: "integer" },
          area: { anyOf: [{ type: "string" }, { type: "null" }] },
          cbo_codigo: { anyOf: [{ type: "string" }, { type: "null" }] },
          descricao: { type: "string" },
          fontes: { type: "array", items: ESQUEMA_FONTE },
        },
        required: ["nome", "nivel_ordem", "area", "cbo_codigo", "descricao", "fontes"],
        additionalProperties: false,
      },
    },
  },
  required: ["missao", "valores", "cargos"],
  additionalProperties: false,
} as const;
