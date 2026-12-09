import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { chaves } from "@/shared/lib/query-keys";
import * as api from "./api";

export function useMeuTime() {
  const { pessoa } = useAuth();
  return useQuery({
    queryKey: chaves.meuTime,
    queryFn: () => api.buscarMeuTime(pessoa!.id),
    enabled: !!pessoa,
  });
}

export function useLiderados(timeId: string | undefined) {
  return useQuery({
    queryKey: chaves.membros(timeId ?? ""),
    queryFn: () => api.listarLiderados(timeId!),
    enabled: !!timeId,
  });
}

export const useCargosAprovados = () =>
  useQuery({ queryKey: [...chaves.cargos, "aprovados"], queryFn: api.listarCargosAprovados });

export function useCriarTime() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: api.criarTime,
    onSuccess: (time) => cliente.setQueryData(chaves.meuTime, time),
  });
}

export const useTestarJira = () => useMutation({ mutationFn: api.testarJira });

export function useCriarLiderado(timeId: string) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: api.criarLiderado,
    onSuccess: () => cliente.invalidateQueries({ queryKey: chaves.membros(timeId) }),
  });
}

export function useRemoverLiderado(timeId: string) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: api.removerLiderado,
    onSuccess: () => cliente.invalidateQueries({ queryKey: chaves.membros(timeId) }),
  });
}

/** Cards, registros, ciclo de cada liderado e última leitura do quadro. */
export function useQuadroDoTime(timeId: string | undefined) {
  return useQuery({ queryKey: chaves.quadroDoTime(timeId ?? ""), queryFn: () => api.carregarQuadroDoTime(timeId!), enabled: !!timeId });
}

/** Competências das pessoas escolhidas para comparar (2 a 4, do próprio time). */
export function useComparacao(pessoas: { id: string; nome: string }[]) {
  const ids = pessoas.map((p) => p.id).sort();
  return useQuery({ queryKey: chaves.comparacao(ids), queryFn: () => api.carregarComparacao(pessoas), enabled: pessoas.length >= 2 });
}

export function useTarefasDaPessoa(pessoaId: string) {
  return useQuery({ queryKey: [...chaves.quadroDoTime("pessoa"), pessoaId], queryFn: () => api.carregarTarefasDaPessoa(pessoaId) });
}

export function useAtualizarTime() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ timeId, nome, projeto }: { timeId: string; nome: string; projeto: string }) =>
      api.atualizarTime(timeId, { nome: nome.trim(), projeto_externo: projeto.trim().toUpperCase() || null }),
    onSettled: () => cliente.invalidateQueries({ queryKey: chaves.meuTime }),
  });
}
