// Estado visual do painel do líder (docs/plano-implementacao.md, seção 8).
// Inativo: nenhuma primeira avaliação concluída no time; tudo em cinza claro,
// sem animação. Ativo: ao menos uma concluída; cores institucionais.

export type EstadoPainel = "inativo" | "ativo";

export function estadoDoPainel(primeirasAvaliacoesConcluidas: number): EstadoPainel {
  return primeirasAvaliacoesConcluidas > 0 ? "ativo" : "inativo";
}

/**
 * Por enquanto o time não tem como concluir a primeira avaliação: ela chega
 * no fluxo de primeira avaliação (autoavaliação mais avaliação comportamental,
 * seção 6 do plano). Até lá, o painel do esquema novo fica sempre inativo.
 */
export function usePainelEstado(): EstadoPainel {
  return estadoDoPainel(0);
}
