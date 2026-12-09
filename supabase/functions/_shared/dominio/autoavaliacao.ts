// Autoavaliação técnica (RF07).
// A pessoa declara, por competência técnica, a frase da régua (M1 a M4) que
// descreve o que faz hoje, ou "não conheço". O que ela declara vira evidência
// fraca (força 1), que nunca sobe nível sozinha: o nível só sobe com cards,
// etapas e a avaliação do líder. Comportamento é avaliado só pelo líder.

import type { Nivel } from "./maturidade.ts";

const NIVEIS: Nivel[] = ["M1", "M2", "M3", "M4"];

/** Régua para competência sem rubrica no modelo nem no catálogo. */
export const REGUA_GENERICA: Record<Nivel, string> = {
  M1: "Faz com orientação, seguindo exemplos.",
  M2: "Faz sozinho nas tarefas do dia a dia.",
  M3: "Resolve os casos difíceis e escolhe a melhor abordagem.",
  M4: "Define o padrão e orienta outras pessoas.",
};

type RubricaParcial = Partial<Record<Nivel, string>> | null | undefined;

/** A primeira régua com os 4 níveis preenchidos (modelo do cargo, depois catálogo); senão, a genérica. */
export function reguaDe(...rubricas: RubricaParcial[]): Record<Nivel, string> {
  const completa = rubricas.find((r) => r && NIVEIS.every((n) => r[n]?.trim()));
  return completa ? (Object.fromEntries(NIVEIS.map((n) => [n, completa[n]!.trim()])) as Record<Nivel, string>) : REGUA_GENERICA;
}

function ehNivel(v: unknown): v is Nivel {
  return typeof v === "string" && (NIVEIS as string[]).includes(v);
}

export interface Declaracao {
  competenciaId: string;
  /** null = "não conheço". */
  nivel: Nivel | null;
}

/**
 * Fica com uma declaração por competência válida (a primeira), com nível M1 a
 * M4 ou null. Devolve também as obrigatórias (as técnicas do cargo) que faltam.
 */
export function validarDeclaracoes(bruto: unknown, validas: Set<string>, obrigatorias: string[]): { declaracoes: Declaracao[]; faltam: string[] } {
  const declaracoes: Declaracao[] = [];
  const vistas = new Set<string>();
  for (const item of Array.isArray(bruto) ? bruto : []) {
    const d = item as { competencia_id?: unknown; nivel?: unknown };
    if (typeof d.competencia_id !== "string" || !validas.has(d.competencia_id) || vistas.has(d.competencia_id)) continue;
    if (d.nivel !== null && !ehNivel(d.nivel)) continue;
    vistas.add(d.competencia_id);
    declaracoes.push({ competenciaId: d.competencia_id, nivel: d.nivel });
  }
  return { declaracoes, faltam: obrigatorias.filter((id) => !vistas.has(id)) };
}
