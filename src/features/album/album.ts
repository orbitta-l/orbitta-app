// Álbum de talentos (RF29, RF30; regra 25): figurinhas só com conquistas.
// A figurinha é montada aqui a partir de um conjunto fechado de campos, para
// nenhum número de maturidade, prontidão ou dificuldade chegar à tela.

export interface ConquistaDeCompetencia {
  nome: string;
  categoria: string | null;
  especializacao: string | null;
}

export interface Figurinha {
  pessoaId: string;
  nome: string;
  cargo: string | null;
  guardada: boolean;
  /** Caminho da foto de perfil (vista por toda a empresa), ou null. */
  fotoPath: string | null;
  destaques: string[];
  competencias: ConquistaDeCompetencia[];
  etapas: string[];
  desafiosSuperados: string[];
}

interface LinhaDoAlbum {
  pessoa_id: string;
  nome: string;
  cargo: string | null;
  guardada: boolean;
  foto_path?: string | null;
  conquistas: { competencias?: ConquistaDeCompetencia[]; etapas?: string[]; desafios_superados?: string[] } | null;
}

/** Só os campos de conquista; qualquer outro campo da linha é ignorado. */
export function paraFigurinha(l: LinhaDoAlbum): Figurinha {
  const competencias = (l.conquistas?.competencias ?? []).map((c) => ({ nome: c.nome, categoria: c.categoria ?? null, especializacao: c.especializacao ?? null }));
  return {
    pessoaId: l.pessoa_id,
    nome: l.nome,
    cargo: l.cargo,
    guardada: !!l.guardada,
    fotoPath: l.foto_path ?? null,
    destaques: competencias.slice(0, 3).map((c) => c.nome),
    competencias,
    etapas: [...(l.conquistas?.etapas ?? [])].sort((a, b) => a.localeCompare(b, "pt-BR")),
    desafiosSuperados: [...(l.conquistas?.desafios_superados ?? [])].sort((a, b) => a.localeCompare(b, "pt-BR")),
  };
}

const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function filtrarAlbum(figurinhas: Figurinha[], f: { busca?: string; categoria?: string; especializacao?: string }) {
  const busca = normal(f.busca?.trim() ?? "");
  return figurinhas
    .filter((x) =>
      x.competencias.some(
        (c) =>
          (!busca || normal(c.nome).includes(busca)) &&
          (!f.categoria || c.categoria === f.categoria) &&
          (!f.especializacao || c.especializacao === f.especializacao),
      ) || (!busca && !f.categoria && !f.especializacao),
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function opcoesDoAlbum(figurinhas: Figurinha[], categoria?: string) {
  const todas = figurinhas.flatMap((f) => f.competencias);
  const unicos = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return {
    categorias: unicos(todas.map((c) => c.categoria)),
    especializacoes: unicos(todas.filter((c) => !categoria || c.categoria === categoria).map((c) => c.especializacao)),
  };
}
