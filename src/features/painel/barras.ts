// Regras das barras dos gráficos do painel: com mais de LIMITE_VERTICAL
// categorias, as barras verticais viram horizontais (rótulo inteiro à esquerda,
// sem esticar a página), em ordem do maior para o menor.

export const LIMITE_VERTICAL = 8;

/** Do maior para o menor pela soma das séries; empate em ordem alfabética. */
export function ordenarPorValor<T extends { rotulo: string } & Record<string, unknown>>(linhas: T[], chaves: string[]): T[] {
  const total = (l: T) => chaves.reduce((s, c) => s + Number(l[c] ?? 0), 0);
  return [...linhas].sort((a, b) => total(b) - total(a) || a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}
