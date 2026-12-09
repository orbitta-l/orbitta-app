import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "./api";

const CHAVE = ["album"] as const;

export const useAlbum = () => useQuery({ queryKey: CHAVE, queryFn: api.carregarAlbum });

export const useVerFigurinha = () => useMutation({ mutationFn: api.verFigurinha });

export function useGuardarFigurinha() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ pessoaId, guardar }: { pessoaId: string; guardar: boolean }) => api.guardarFigurinha(pessoaId, guardar),
    onSettled: () => cliente.invalidateQueries({ queryKey: CHAVE }),
  });
}
