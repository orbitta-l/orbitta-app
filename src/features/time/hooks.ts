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
