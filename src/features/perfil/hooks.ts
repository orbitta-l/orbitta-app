import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { caminhoDaMinhaFoto, enviarFoto, removerFoto, urlsDasFotos } from "./api";
import { reduzirParaWebp } from "./imagem";

const CHAVE = ["perfil", "foto"] as const;
// As URLs assinadas valem 1 hora; renova antes.
const VALIDADE_MS = 50 * 60_000;

/** URL da minha foto, ou null. */
export function useMinhaFoto() {
  const { pessoa } = useAuth();
  return useQuery({
    queryKey: [...CHAVE, "minha", pessoa?.id],
    queryFn: async () => {
      const caminho = await caminhoDaMinhaFoto(pessoa!.id);
      if (!caminho) return null;
      return (await urlsDasFotos([caminho]))[caminho] ?? null;
    },
    enabled: !!pessoa,
    staleTime: VALIDADE_MS,
  });
}

/** URLs das fotos de várias pessoas, por caminho (foto_path). */
export function useFotos(caminhos: (string | null | undefined)[]) {
  const lista = [...new Set(caminhos.filter((c): c is string => !!c))].sort();
  return useQuery({
    queryKey: [...CHAVE, "lista", lista],
    queryFn: () => urlsDasFotos(lista),
    enabled: lista.length > 0,
    staleTime: VALIDADE_MS,
  });
}

/** Foto de cada pessoa por id, a partir do foto_path de cada uma. */
export function useFotosPorPessoa(pessoas: { id: string; foto_path?: string | null }[]) {
  const fotos = useFotos(pessoas.map((p) => p.foto_path));
  return (id: string): string | null => {
    const caminho = pessoas.find((p) => p.id === id)?.foto_path;
    return (caminho && fotos.data?.[caminho]) || null;
  };
}

export function useTrocarFoto() {
  const qc = useQueryClient();
  const atualizar = () => qc.invalidateQueries({ queryKey: CHAVE });
  return {
    enviar: useMutation({ mutationFn: async (arquivo: Blob) => enviarFoto(await reduzirParaWebp(arquivo)), onSuccess: atualizar }),
    remover: useMutation({ mutationFn: removerFoto, onSuccess: atualizar }),
  };
}
