// Modelo de cargo gerado pela IA (RI04): competências com peso, fontes e
// rubrica de quatro níveis. A validação garante que nada entra sem fonte real.

import { ESQUEMA_FONTE, type ContextoFontes, type Fonte, filtrarFontes } from "./fontes.ts";
import { normalizar } from "./texto.ts";

export const NIVEIS = ["M1", "M2", "M3", "M4"] as const;
export type Nivel = (typeof NIVEIS)[number];
export type Peso = 1 | 2 | 3;

export interface CompetenciaGerada {
  nome: string;
  tipo: "tecnica" | "comportamental";
  /** Hierarquia: categoria > especialização > competência. */
  categoria: string;
  especializacao: string;
  descricao: string;
  peso: Peso;
  justificativa_peso: string;
  fontes: Fonte[];
  rubrica: Record<Nivel, string>;
}

export interface ModeloGerado {
  resumo: string;
  competencias: CompetenciaGerada[];
}

export type ResultadoValidacao =
  | { ok: true; modelo: ModeloGerado; avisos: string[] }
  | { ok: false; erros: string[] };

const MAXIMO_COMPETENCIAS = 16;

/**
 * Valida o modelo devolvido pela IA. Competências sem nenhuma fonte válida são
 * descartadas (com aviso); o modelo é rejeitado se nada sobrar ou se faltar
 * algum nível da rubrica.
 */
export function validarModeloGerado(bruto: unknown, contexto: ContextoFontes): ResultadoValidacao {
  const erros: string[] = [];
  const avisos: string[] = [];

  if (!bruto || typeof bruto !== "object") return { ok: false, erros: ["resposta vazia"] };
  const { resumo, competencias } = bruto as Partial<ModeloGerado>;

  if (!Array.isArray(competencias) || competencias.length === 0) {
    return { ok: false, erros: ["o modelo não tem competências"] };
  }

  const vistas = new Set<string>();
  const aceitas: CompetenciaGerada[] = [];

  for (const item of competencias.slice(0, MAXIMO_COMPETENCIAS)) {
    const nome = (item?.nome ?? "").trim();
    if (!nome) {
      erros.push("competência sem nome");
      continue;
    }
    const chave = normalizar(nome);
    if (vistas.has(chave)) {
      avisos.push(`competência repetida descartada: ${nome}`);
      continue;
    }
    const categoria = (item.categoria ?? "").trim();
    const especializacao = (item.especializacao ?? "").trim();
    if (!categoria || !especializacao) {
      erros.push(`${nome}: falta a categoria ou a especialização`);
      continue;
    }
    if (item.tipo !== "tecnica" && item.tipo !== "comportamental") {
      erros.push(`${nome}: tipo inválido`);
      continue;
    }
    if (![1, 2, 3].includes(item.peso)) {
      erros.push(`${nome}: peso deve ser 1, 2 ou 3`);
      continue;
    }
    const faltando = NIVEIS.filter((nivel) => !item.rubrica?.[nivel]?.trim());
    if (faltando.length > 0) {
      erros.push(`${nome}: rubrica sem ${faltando.join(", ")}`);
      continue;
    }

    const { validas, erros: errosFontes } = filtrarFontes(item.fontes ?? [], contexto);
    if (validas.length === 0) {
      avisos.push(`${nome} descartada: nenhuma fonte válida (${errosFontes.join("; ") || "sem fontes"})`);
      continue;
    }
    if (errosFontes.length > 0) avisos.push(`${nome}: ${errosFontes.length} fonte(s) inválida(s) removida(s)`);

    vistas.add(chave);
    aceitas.push({
      nome,
      tipo: item.tipo,
      categoria,
      especializacao,
      descricao: (item.descricao ?? "").trim(),
      peso: item.peso,
      justificativa_peso: (item.justificativa_peso ?? "").trim(),
      fontes: validas,
      rubrica: Object.fromEntries(NIVEIS.map((nivel) => [nivel, item.rubrica[nivel].trim()])) as Record<Nivel, string>,
    });
  }

  if (erros.length > 0) return { ok: false, erros };
  if (aceitas.length === 0) return { ok: false, erros: ["nenhuma competência com fonte válida", ...avisos] };
  if (!aceitas.some((c) => c.tipo === "comportamental")) {
    avisos.push("o modelo não tem competências comportamentais; acrescente no editor se precisar");
  }

  return { ok: true, modelo: { resumo: (resumo ?? "").trim(), competencias: aceitas }, avisos };
}

/** Esquema JSON da resposta da IA (saída estruturada). */
export const ESQUEMA_MODELO = {
  type: "object",
  properties: {
    resumo: { type: "string" },
    competencias: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nome: { type: "string" },
          tipo: { type: "string", enum: ["tecnica", "comportamental"] },
          categoria: { type: "string" },
          especializacao: { type: "string" },
          descricao: { type: "string" },
          peso: { type: "integer", enum: [1, 2, 3] },
          justificativa_peso: { type: "string" },
          fontes: { type: "array", items: ESQUEMA_FONTE },
          rubrica: {
            type: "object",
            properties: {
              M1: { type: "string" },
              M2: { type: "string" },
              M3: { type: "string" },
              M4: { type: "string" },
            },
            required: ["M1", "M2", "M3", "M4"],
            additionalProperties: false,
          },
        },
        required: ["nome", "tipo", "categoria", "especializacao", "descricao", "peso", "justificativa_peso", "fontes", "rubrica"],
        additionalProperties: false,
      },
    },
  },
  required: ["resumo", "competencias"],
  additionalProperties: false,
} as const;
