// Chaves de cache do TanStack Query. Toda mutação invalida as chaves que afeta.

export const chaves = {
  empresa: ["empresa"] as const,
  areas: ["areas"] as const,
  documentos: ["rh", "documentos"] as const,
  referencias: (tipo: string) => ["referencias", tipo] as const,
  cargos: ["cargos"] as const,
  competencias: ["competencias"] as const,
  hierarquia: ["hierarquia"] as const,
  modelos: ["modelos"] as const,
  modelo: (id: string) => ["modelos", id] as const,
  lideres: ["rh", "lideres"] as const,
  // Escada de carreira e perfis técnicos (ADR 0009)
  escadas: ["carreira", "escadas"] as const,
  perfis: ["carreira", "perfis"] as const,
  perfil: (id: string) => ["carreira", "perfis", id] as const,
  modelosCompostos: ["carreira", "compostos"] as const,
  fontesDaGeracao: (camada: string, categoria: string) => ["carreira", "fontes", camada, categoria] as const,
  meuTime: ["time", "meu"] as const,
  membros: (timeId: string) => ["time", timeId, "membros"] as const,
  // Primeira avaliação e painel (fluxos 4 e 5)
  autoavaliacao: ["autoavaliacao"] as const,
  minhaEstrela: ["liderado", "estrela"] as const,
  comportamental: (pessoaId: string) => ["comportamental", pessoaId] as const,
  painel: ["painel"] as const,
  painelDoTime: (timeId: string) => ["painel", timeId] as const,
  fichaLiderado: (pessoaId: string) => ["painel", "ficha", pessoaId] as const,
  // Trilha e comprovação (RF18 a RF20)
  trilhas: ["trilha"] as const,
  trilha: (pessoaId: string) => ["trilha", pessoaId] as const,
  // Registro do card (ADR 0014)
  meusCards: ["cards", "meus"] as const,
  catalogoTecnologias: ["tecnologias"] as const,
  colegas: ["time", "colegas"] as const,
  // Área do líder (ADR 0015)
  quadroDoTime: (timeId: string) => ["painel", "quadro", timeId] as const,
  comparacao: (ids: string[]) => ["painel", "comparacao", ...ids] as const,
};
