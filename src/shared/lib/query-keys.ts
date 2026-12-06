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
  meuTime: ["time", "meu"] as const,
  membros: (timeId: string) => ["time", timeId, "membros"] as const,
};
