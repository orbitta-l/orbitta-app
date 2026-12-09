import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import * as api from "./api";

const CHAVE = ["avaliacoes"] as const;

/** Contador do menu: avaliações com autoavaliação feita, esperando o líder. */
export function useAvaliacoesPendentes() {
  const { pessoa, perfis } = useAuth();
  return useQuery({
    queryKey: [...CHAVE, "pendentes", pessoa?.id],
    queryFn: () => api.contarPendentes(pessoa!.id),
    enabled: !!pessoa && perfis.includes("lider"),
    refetchInterval: 60_000,
  });
}

export function useCiclosDoTime(timeId: string | undefined) {
  return useQuery({ queryKey: [...CHAVE, "time", timeId], queryFn: () => api.carregarCiclosDoTime(timeId!), enabled: !!timeId });
}

function useAcao<A>(executar: (a: A) => Promise<void>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: executar,
    onSettled: () => {
      void cliente.invalidateQueries({ queryKey: CHAVE });
      void cliente.invalidateQueries({ queryKey: ["painel"] });
    },
  });
}

export const useAbrirCicloAgora = () => useAcao(api.abrirCicloAgora);
export const useMudarDataDoCiclo = () => useAcao(({ pessoaId, data }: { pessoaId: string; data: string }) => api.mudarDataDoCiclo(pessoaId, data));
