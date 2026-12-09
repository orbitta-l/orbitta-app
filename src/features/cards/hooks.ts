import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { chaves } from "@/shared/lib/query-keys";
import * as api from "./api";

export function useMeusCards() {
  const { pessoa } = useAuth();
  return useQuery({ queryKey: chaves.meusCards, queryFn: () => api.carregarMeusCards(pessoa!.id), enabled: !!pessoa });
}

/** Catálogo e colegas mudam pouco: ficam em cache por 10 minutos. */
export const useCatalogoTecnologias = () =>
  useQuery({ queryKey: chaves.catalogoTecnologias, queryFn: api.carregarCatalogo, staleTime: 600_000 });

export const useColegas = () => useQuery({ queryKey: chaves.colegas, queryFn: api.carregarColegas, staleTime: 600_000 });

/** Um registro pode acender a estrela, abrir rota na trilha e comprovar etapa. */
export function useRegistrarCard() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: api.registrarCard,
    onSettled: () => {
      void cliente.invalidateQueries({ queryKey: chaves.meusCards });
      void cliente.invalidateQueries({ queryKey: chaves.minhaEstrela });
      void cliente.invalidateQueries({ queryKey: chaves.trilhas });
    },
  });
}
