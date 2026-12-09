// Tecnologias do registro do card: normalização por apelidos ("reactjs" vira "React") e
// ligação com as competências do modelo de cargo.

import { normalizar } from "./texto.ts";

export interface TecnologiaCatalogo {
  nome: string;
  apelidos: string[];
  /** Pedaços do nome da competência a que a tecnologia serve (sem acento, minúsculas). */
  palavras_competencia: string[];
}

export interface CompetenciaParaLigar {
  id: string;
  nome: string;
  especializacao?: string | null;
  categoria?: string | null;
}

/** Chave de comparação: sem acento, minúsculas, só letras, números, + e #. */
function chave(texto: string): string {
  return normalizar(texto).replace(/[^a-z0-9+#]/g, "");
}

export function normalizarTecnologia(bruto: string, catalogo: TecnologiaCatalogo[]): { nome: string; conhecida: boolean } {
  const alvo = chave(bruto);
  const achada = catalogo.find((t) => chave(t.nome) === alvo || t.apelidos.some((a) => chave(a) === alvo));
  return achada ? { nome: achada.nome, conhecida: true } : { nome: bruto.trim(), conhecida: false };
}

function contemAlguma(texto: string | null | undefined, termos: string[]): boolean {
  if (!texto) return false;
  const alvo = ` ${normalizar(texto)} `;
  return termos.some((t) => alvo.includes(t));
}

/**
 * Competências do modelo ligadas à tecnologia, da mais específica para a mais
 * ampla: o nome da competência cita a tecnologia; ou cita uma das palavras da
 * tecnologia; ou a especialização cita; ou a categoria cita. Fica a primeira
 * faixa que achar alguma, para um card não virar evidência de tudo.
 */
export function competenciasDaTecnologia(
  tecnologia: Pick<TecnologiaCatalogo, "palavras_competencia"> & Partial<Pick<TecnologiaCatalogo, "nome" | "apelidos">>,
  competencias: CompetenciaParaLigar[],
): string[] {
  const nomes = [tecnologia.nome, ...(tecnologia.apelidos ?? [])]
    .filter((n): n is string => !!n && normalizar(n).length >= 3)
    .map((n) => ` ${normalizar(n)} `);
  const palavras = tecnologia.palavras_competencia.map(normalizar).filter(Boolean);

  const faixas: ((c: CompetenciaParaLigar) => boolean)[] = [
    (c) => contemAlguma(c.nome, nomes),
    (c) => contemAlguma(c.nome, palavras),
    (c) => contemAlguma(c.especializacao, palavras),
    (c) => contemAlguma(c.categoria, palavras),
  ];
  for (const naFaixa of faixas) {
    const achadas = competencias.filter(naFaixa).map((c) => c.id);
    if (achadas.length) return achadas;
  }
  return [];
}
