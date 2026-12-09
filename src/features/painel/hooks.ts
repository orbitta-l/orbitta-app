import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { chaves } from "@/shared/lib/query-keys";
import { useLiderados } from "@/features/time/hooks";
import * as api from "./api";
import { estadoDoPainel } from "./estado";
import { situacoesDaPrimeiraAvaliacao, ultimaPorPessoa } from "./painel";

/** Painel do time: liderados, situação da primeira avaliação, maturidade, quadro e barreiras. */
export function usePainelDoTime(timeId: string) {
  const liderados = useLiderados(timeId);
  const ids = (liderados.data ?? []).map((l) => l.id);
  const dados = useQuery({
    queryKey: [...chaves.painelDoTime(timeId), ids],
    queryFn: () => api.carregarPainel(timeId, ids),
    enabled: !!liderados.data,
  });

  return useMemo(() => {
    const situacoes = situacoesDaPrimeiraAvaliacao(ids, dados.data?.autoavaliacoes ?? [], dados.data?.comportamentais ?? []);
    const concluidas = [...situacoes.values()].filter((s) => s.concluida).length;
    return {
      carregando: liderados.isLoading || dados.isLoading,
      erro: liderados.error ?? dados.error,
      tentarDeNovo: () => {
        void liderados.refetch();
        void dados.refetch();
      },
      liderados: liderados.data ?? [],
      situacoes,
      concluidas,
      estado: estadoDoPainel(concluidas),
      maturidades: ultimaPorPessoa(dados.data?.maturidades ?? []),
      dados: dados.data,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liderados.data, liderados.isLoading, liderados.error, dados.data, dados.isLoading, dados.error]);
}

export function useSincronizarJira() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: api.sincronizarJira,
    onSettled: () => cliente.invalidateQueries({ queryKey: chaves.painel }),
  });
}

export const useFichaLiderado = (pessoaId: string | undefined) =>
  useQuery({ queryKey: chaves.fichaLiderado(pessoaId ?? ""), queryFn: () => api.carregarFicha(pessoaId!), enabled: !!pessoaId });

export function useMinhaEstrela() {
  const { pessoa } = useAuth();
  return useQuery({ queryKey: chaves.minhaEstrela, queryFn: () => api.carregarMinhaEstrela(pessoa!.id), enabled: !!pessoa });
}
