// Estado visual do painel do líder (docs/plano-implementacao.md, seção 8).
// Inativo: nenhuma primeira avaliação concluída no time; tudo em cinza claro,
// sem animação. Ativo: ao menos uma concluída; cores de gráfico da marca.

export type EstadoPainel = "inativo" | "ativo";

export function estadoDoPainel(primeirasAvaliacoesConcluidas: number): EstadoPainel {
  return primeirasAvaliacoesConcluidas > 0 ? "ativo" : "inativo";
}

/**
 * Cores dos gráficos por estado e tema, decididas num lugar só (seção 8.2). Os
 * tons de série são os de gráfico da identidade visual (azul e cobre derivados,
 * validados contra daltonismo) e valem nos dois temas; a escala vai do nível
 * mais baixo ao mais alto. No escuro, grade e textos mudam para o fundo noite.
 */
export function paletaGrafico(estado: EstadoPainel, escuro = false) {
  if (escuro) {
    return estado === "ativo"
      ? {
          serie1: "#1B59CD",
          serie2: "#D87D4B",
          escala: ["#0546B9", "#2B69DE", "#508DFF", "#8BB4FE", "#CEDFFD"],
          grade: "#2A3456",
          texto: "#FFFFFF",
          textoSuave: "#CFD0CE",
          animar: true,
        }
      : {
          serie1: "#4A5272",
          serie2: "#3A4262",
          escala: ["#2E3656", "#353D5D", "#3C4464", "#434B6B", "#4A5272"],
          grade: "#2A3456",
          texto: "#CFD0CE",
          textoSuave: "#CFD0CE",
          animar: false,
        };
  }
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
