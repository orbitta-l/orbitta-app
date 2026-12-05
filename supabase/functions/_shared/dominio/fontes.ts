// Fontes que sustentam cada item gerado pela IA (documento do RH, CBO ou SFIA).
// Uma fonte só é aceita se existir de verdade: documento com o trecho citado,
// ou código presente na tabela referencias_publicas.

import { trechoExiste } from "./texto.ts";

export type TipoFonte = "documento" | "cbo" | "sfia" | "rh";

export interface Fonte {
  tipo: TipoFonte;
  /** id do documento, código CBO (ex.: 2124-05) ou código SFIA (ex.: PROG). */
  referencia: string;
  /** Trecho citado do documento; obrigatório quando tipo = "documento". */
  trecho?: string | null;
}

export interface ContextoFontes {
  /** id do documento -> texto extraído. */
  documentos: Map<string, string>;
  codigosCbo: Set<string>;
  codigosSfia: Set<string>;
}

/** Devolve a mensagem de erro da fonte, ou null se ela for válida. */
export function erroDaFonte(fonte: Fonte, contexto: ContextoFontes): string | null {
  switch (fonte.tipo) {
    case "documento": {
      const texto = contexto.documentos.get(fonte.referencia);
      if (texto === undefined) return `documento ${fonte.referencia} não existe`;
      if (!fonte.trecho || !trechoExiste(texto, fonte.trecho)) {
        return `trecho citado não aparece no documento ${fonte.referencia}`;
      }
      return null;
    }
    case "cbo":
      return contexto.codigosCbo.has(fonte.referencia) ? null : `código CBO ${fonte.referencia} não está nas referências`;
    case "sfia":
      return contexto.codigosSfia.has(fonte.referencia) ? null : `código SFIA ${fonte.referencia} não está nas referências`;
    case "rh":
      // Fonte manual do RH (competência criada no editor); a IA não pode usá-la.
      return "a IA não pode usar a fonte \"definida pelo RH\"";
    default:
      return `tipo de fonte desconhecido`;
  }
}

/** Mantém só as fontes válidas e devolve os erros das descartadas. */
export function filtrarFontes(fontes: Fonte[], contexto: ContextoFontes): { validas: Fonte[]; erros: string[] } {
  const validas: Fonte[] = [];
  const erros: string[] = [];
  for (const fonte of fontes) {
    const erro = erroDaFonte(fonte, contexto);
    if (erro) erros.push(erro);
    else validas.push(fonte);
  }
  return { validas, erros };
}

/** Esquema JSON de uma fonte, para as saídas estruturadas da IA. */
export const ESQUEMA_FONTE = {
  type: "object",
  properties: {
    tipo: { type: "string", enum: ["documento", "cbo", "sfia"] },
    referencia: { type: "string" },
    trecho: { anyOf: [{ type: "string" }, { type: "null" }] },
  },
  required: ["tipo", "referencia", "trecho"],
  additionalProperties: false,
} as const;
