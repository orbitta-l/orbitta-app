// Trilha padrão de cargos de tecnologia (Estagiário, Dev I, Dev II, Especialista I e II), para empresas que não têm descrição
// de cargos nos documentos. O RH ajusta nomes e níveis antes de confirmar.
// Todos usam a CBO 2124-05 (Analista de desenvolvimento de sistemas); o
// estágio usa a ocupação da área de destino, como pede a regra da CBO.

export interface CargoSugerido {
  nome: string;
  nivel_ordem: number;
  area: string;
  cbo_codigo: string;
  descricao: string;
}

export const TRILHA_PADRAO_TECNOLOGIA: CargoSugerido[] = [
  {
    nome: "Estagiário de Desenvolvimento",
    nivel_ordem: 1,
    area: "Tecnologia",
    cbo_codigo: "2124-05",
    descricao: "Aprende a desenvolver software no dia a dia do time, entregando tarefas pequenas com acompanhamento.",
  },
  {
    nome: "Dev I",
    nivel_ordem: 2,
    area: "Tecnologia",
    cbo_codigo: "2124-05",
    descricao: "Entrega funcionalidades de complexidade baixa e média com autonomia crescente.",
  },
  {
    nome: "Dev II",
    nivel_ordem: 3,
    area: "Tecnologia",
    cbo_codigo: "2124-05",
    descricao: "Resolve problemas de média e alta complexidade com autonomia e orienta pessoas menos experientes.",
  },
  {
    nome: "Especialista I",
    nivel_ordem: 4,
    area: "Tecnologia",
    cbo_codigo: "2124-05",
    descricao: "Define soluções técnicas de alta complexidade e é referência técnica para o time.",
  },
  {
    nome: "Especialista II",
    nivel_ordem: 5,
    area: "Tecnologia",
    cbo_codigo: "2124-05",
    descricao: "Referência na área: influencia decisões técnicas do time e da empresa e desenvolve outras pessoas.",
  },
];
