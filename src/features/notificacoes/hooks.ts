import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import * as api from "./api";

const CHAVE = ["notificacoes"] as const;

/** Atualiza a cada minuto, sem e-mail nem push (MVP). */
export function useNotificacoes() {
  const { pessoa } = useAuth();
  return useQuery({ queryKey: CHAVE, queryFn: () => api.listarNotificacoes(pessoa!.id), enabled: !!pessoa, refetchInterval: 60_000 });
}

export function useMarcarComoLida() {
  const cliente = useQueryClient();
  return useMutation({ mutationFn: api.marcarComoLida, onSettled: () => cliente.invalidateQueries({ queryKey: CHAVE }) });
}
