import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chaves } from "@/shared/lib/query-keys";
import * as api from "./api";

export const useAutoavaliacao = () =>
  useQuery({ queryKey: chaves.autoavaliacao, queryFn: api.carregarAutoavaliacao, staleTime: 5 * 60_000 });

export function useEnviarAutoavaliacao() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: api.enviarAutoavaliacao,
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: chaves.autoavaliacao });
      cliente.invalidateQueries({ queryKey: chaves.minhaEstrela });
      cliente.invalidateQueries({ queryKey: chaves.painel });
    },
  });
}

export const useComportamental = (pessoaId: string | undefined) =>
  useQuery({
    queryKey: chaves.comportamental(pessoaId ?? ""),
    queryFn: () => api.carregarComportamental(pessoaId!),
    enabled: !!pessoaId,
  });

export function useConcluirComportamental(pessoaId: string) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ notas, comentario }: { notas: Parameters<typeof api.concluirComportamental>[1]; comentario: string }) =>
      api.concluirComportamental(pessoaId, notas, comentario),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: chaves.comportamental(pessoaId) });
      cliente.invalidateQueries({ queryKey: chaves.painel });
    },
  });
}
