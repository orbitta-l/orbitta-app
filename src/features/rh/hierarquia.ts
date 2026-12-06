// Hierarquia das competências: categoria > especialização > competência.
// Funções puras usadas pelo editor do modelo e pelo diálogo de classificar.

export type TipoCompetencia = "tecnica" | "comportamental";

/** Especialização como vem do banco, com a categoria embutida. */
export interface EspecializacaoComCategoria {
  nome: string;
  categorias: { nome: string } | null;
}

interface ComHierarquia {
  competencias: { especializacoes: EspecializacaoComCategoria | null };
}

export interface GrupoEspecializacao<T> {
  /** null = competência ainda sem classificação. */
  especializacao: string | null;
  cards: T[];
}

export interface GrupoCategoria<T> {
  categoria: string | null;
  especializacoes: GrupoEspecializacao<T>[];
}

const porNome = (a: string | null, b: string | null) => {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b, "pt-BR");
};

/** Agrupa os cards por categoria e especialização; os sem classificação vão para o fim. */
export function agruparPorHierarquia<T extends ComHierarquia>(cards: T[]): GrupoCategoria<T>[] {
  const categorias = new Map<string | null, Map<string | null, T[]>>();
  for (const card of cards) {
    const esp = card.competencias.especializacoes;
    const categoria = esp?.categorias?.nome ?? null;
    const especializacao = categoria ? esp!.nome : null;
    const grupo = categorias.get(categoria) ?? new Map<string | null, T[]>();
    grupo.set(especializacao, [...(grupo.get(especializacao) ?? []), card]);
    categorias.set(categoria, grupo);
  }
  return [...categorias]
    .sort(([a], [b]) => porNome(a, b))
    .map(([categoria, especializacoes]) => ({
      categoria,
      especializacoes: [...especializacoes]
        .sort(([a], [b]) => porNome(a, b))
        .map(([especializacao, itens]) => ({ especializacao, cards: itens })),
    }));
}

export interface OpcaoCategoria {
  categoria: string;
  tipo: TipoCompetencia;
  especializacoes: string[];
}

/**
 * Sugestões para os campos encadeados: a hierarquia da empresa primeiro (o nome
 * dela vale), completada pelo catálogo base, sem repetir maiúsculas e minúsculas.
 */
export function opcoesDeHierarquia(
  daEmpresa: { nome: string; tipo: string; especializacoes: { nome: string }[] }[],
  base: { tipo: string; categoria: string; especializacao: string }[],
): OpcaoCategoria[] {
  const mapa = new Map<string, { categoria: string; tipo: TipoCompetencia; especializacoes: Map<string, string> }>();
  const incluir = (categoria: string, tipo: string, especializacao?: string) => {
    const chave = categoria.trim().toLowerCase();
    const atual = mapa.get(chave) ?? { categoria: categoria.trim(), tipo: tipo as TipoCompetencia, especializacoes: new Map() };
    if (especializacao) {
      const chaveEsp = especializacao.trim().toLowerCase();
      if (!atual.especializacoes.has(chaveEsp)) atual.especializacoes.set(chaveEsp, especializacao.trim());
    }
    mapa.set(chave, atual);
  };
  for (const c of daEmpresa) {
    incluir(c.nome, c.tipo);
    for (const e of c.especializacoes) incluir(c.nome, c.tipo, e.nome);
  }
  for (const b of base) incluir(b.categoria, b.tipo, b.especializacao);

  return [...mapa.values()]
    .map((o) => ({
      categoria: o.categoria,
      tipo: o.tipo,
      especializacoes: [...o.especializacoes.values()].sort((a, b) => a.localeCompare(b, "pt-BR")),
    }))
    .sort((a, b) => a.categoria.localeCompare(b.categoria, "pt-BR"));
}

/** Rótulo curto "Categoria › Especialização". */
export function rotuloDaHierarquia(esp: EspecializacaoComCategoria | null): string | null {
  return esp?.categorias ? `${esp.categorias.nome} › ${esp.nome}` : null;
}
