// Dados do desempenho do time, usados no Desempenho e no Início do líder: o
// painel do time e o que só o desempenho carrega (nível esperado, etapas e
// barreiras). A mesma chave de consulta mantém o cache entre as duas telas.

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePainelDoTime } from "@/features/painel/hooks";
import { carregarDesempenho } from "./api";

export function useDesempenhoDoTime(timeId: string) {
  const painel = usePainelDoTime(timeId);
  const liderados = useMemo(() => [...painel.liderados].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), [painel.liderados]);
  const extra = useQuery({
    queryKey: ["painel", "desempenho", timeId, liderados.map((l) => l.id)],
    queryFn: () => carregarDesempenho(liderados.map((l) => ({ id: l.id, nome: l.nome })), timeId),
    enabled: liderados.length > 0,
  });
  return { painel, liderados, extra };
}
