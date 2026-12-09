// Estado visual do painel do líder (docs/plano-implementacao.md, seção 8).
// Inativo: nenhuma primeira avaliação concluída no time; tudo em cinza claro,
// sem animação. Ativo: ao menos uma concluída; cores de gráfico da marca.

export type EstadoPainel = "inativo" | "ativo";

export function estadoDoPainel(primeirasAvaliacoesConcluidas: number): EstadoPainel {
  return primeirasAvaliacoesConcluidas > 0 ? "ativo" : "inativo";
}

/**
 * Cores dos gráficos por estado, decididas num lugar só (seção 8.2). Os tons
 * de série são os de gráfico da identidade visual (azul e cobre derivados,
 * validados contra daltonismo); a escala vai do nível mais baixo ao mais alto.
 */
export function paletaGrafico(estado: EstadoPainel) {
  return estado === "ativo"
    ? {
        serie1: "#1B59CD",
        serie2: "#D87D4B",
        escala: ["#90B8FE", "#5791FC", "#2E6CE2", "#0949BC", "#012873"],
        grade: "#CFD0CE",
        texto: "#000303",
        textoSuave: "#52627A",
        animar: true,
      }
    : {
        serie1: "#CFD0CE",
        serie2: "#E3E4E2",
        escala: ["#E3E4E2", "#DADBD9", "#D2D3D1", "#CACBC9", "#C2C3C1"],
        grade: "#E3E4E2",
        texto: "#6B7280",
        textoSuave: "#6B7280",
        animar: false,
      };
}
