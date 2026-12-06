// Progresso do RH nos quatro passos da ingestão (seção 3 do plano), calculado
// a partir do que já está no banco. Função pura: testável e usada pelo
// assistente de passos de todas as telas do RH.

export type IdPasso = "documentos" | "conferencia" | "modelos" | "lideres";
export type SituacaoPasso = "concluido" | "atual" | "pendente";

export interface DadosProgresso {
  documentosLidos: number;
  temMissaoOuValores: boolean;
  totalCargos: number;
  cargosAprovados: number;
  totalLideres: number;
}

export interface Passo {
  id: IdPasso;
  numero: number;
  titulo: string;
  rota: string;
  situacao: SituacaoPasso;
  resumo: string;
}

const BASE: { id: IdPasso; titulo: string; rota: string }[] = [
  { id: "documentos", titulo: "Documentos", rota: "/rh/documentos" },
  { id: "conferencia", titulo: "Conferência", rota: "/rh/conferencia" },
  { id: "modelos", titulo: "Cargos e modelos", rota: "/rh/cargos" },
  { id: "lideres", titulo: "Líderes", rota: "/rh/lideres" },
];

export function calcularProgresso(d: DadosProgresso): { passos: Passo[]; proximo: Passo | null; concluidos: number } {
  const concluido: Record<IdPasso, boolean> = {
    // Basta a missão e os valores: enviados em documento ou digitados na conferência.
    documentos: d.documentosLidos > 0 || d.temMissaoOuValores,
    conferencia: d.temMissaoOuValores && d.totalCargos > 0,
    modelos: d.totalCargos > 0 && d.cargosAprovados === d.totalCargos,
    lideres: d.totalLideres > 0,
  };
  const resumo: Record<IdPasso, string> = {
    documentos: d.documentosLidos > 0 ? `${d.documentosLidos} lido(s)` : d.temMissaoOuValores ? "Missão digitada" : "Nenhum ainda",
    conferencia: d.totalCargos > 0 ? `${d.totalCargos} cargo(s)` : "A fazer",
    modelos: d.totalCargos > 0 ? `${d.cargosAprovados} de ${d.totalCargos} aprovado(s)` : "Sem cargos",
    lideres: d.totalLideres > 0 ? `${d.totalLideres} convidado(s)` : "Nenhum ainda",
  };

  let atualJaMarcado = false;
  const passos = BASE.map((passo, indice): Passo => {
    let situacao: SituacaoPasso = "pendente";
    if (concluido[passo.id]) situacao = "concluido";
    else if (!atualJaMarcado) {
      situacao = "atual";
      atualJaMarcado = true;
    }
    return { ...passo, numero: indice + 1, situacao, resumo: resumo[passo.id] };
  });

  return {
    passos,
    proximo: passos.find((p) => p.situacao === "atual") ?? null,
    concluidos: passos.filter((p) => p.situacao === "concluido").length,
  };
}
