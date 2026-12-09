import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { chaves } from "@/shared/lib/query-keys";
import * as api from "./api";

/** Trilha de uma pessoa: a própria (sem argumento) ou a de um liderado, para o líder. */
export function useTrilha(pessoaId?: string) {
  const { pessoa } = useAuth();
  const alvo = pessoaId ?? pessoa?.id;
  return useQuery({ queryKey: chaves.trilha(alvo ?? ""), queryFn: () => api.carregarTrilha(alvo!), enabled: !!alvo });
}

/** Toda ação na trilha invalida a trilha e a estrela (uma etapa comprovada acende ponto). */
function useAcaoQueAtualiza<A, R>(executar: (a: A) => Promise<R>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: executar,
    onSettled: () => {
      void cliente.invalidateQueries({ queryKey: chaves.trilhas });
      void cliente.invalidateQueries({ queryKey: chaves.minhaEstrela });
      void cliente.invalidateQueries({ queryKey: chaves.painel });
    },
  });
}

export const useMontarTrilha = () => useAcaoQueAtualiza(() => api.montarTrilha());

export const useAcaoNaEtapa = () =>
  useAcaoQueAtualiza(({ acao, etapaId, motivo }: { acao: api.AcaoEtapa; etapaId: string; motivo?: string }) => api.agirNaEtapa(acao, etapaId, motivo));

export const useResponderAjuste = () =>
  useAcaoQueAtualiza(({ etapaId, manter }: { etapaId: string; manter: boolean }) => api.responderAjuste(etapaId, manter));
