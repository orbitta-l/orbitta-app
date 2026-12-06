import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { chaves } from "@/shared/lib/query-keys";
import * as api from "./api";
import { calcularProgresso } from "./progresso";

/** Mutação que invalida as chaves informadas ao terminar com sucesso. */
function useMutacao<Entrada, Saida>(executar: (entrada: Entrada) => Promise<Saida>, invalidar: QueryKey[]) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: executar,
    onSuccess: () => Promise.all(invalidar.map((queryKey) => cliente.invalidateQueries({ queryKey }))),
  });
}

export const useEmpresa = () => useQuery({ queryKey: chaves.empresa, queryFn: api.buscarEmpresa });
export const useDocumentos = () => useQuery({ queryKey: chaves.documentos, queryFn: api.listarDocumentos });
export const useCargos = () => useQuery({ queryKey: chaves.cargos, queryFn: api.listarCargos });
export const useCompetencias = () => useQuery({ queryKey: chaves.competencias, queryFn: api.listarCompetencias });
export const useHierarquia = () => useQuery({ queryKey: chaves.hierarquia, queryFn: api.listarHierarquia });
export const useLideres = () => useQuery({ queryKey: chaves.lideres, queryFn: api.listarLideres });
export const useReferencias = (tipo: "cbo" | "sfia") =>
  useQuery({ queryKey: chaves.referencias(tipo), queryFn: () => api.listarReferencias(tipo), staleTime: Infinity });
export const useModelo = (modeloId: string) =>
  useQuery({ queryKey: chaves.modelo(modeloId), queryFn: () => api.buscarModelo(modeloId), enabled: !!modeloId });

export const useEnviarDocumentos = (empresaId: string) =>
  useMutacao(
    async (arquivos: File[]) => {
      const falhas: string[] = [];
      for (const arquivo of arquivos) {
        await api.enviarDocumento(empresaId, arquivo).catch((erro: Error) => falhas.push(erro.message));
      }
      if (falhas.length) throw new Error(falhas.join(" "));
    },
    [chaves.documentos],
  );

export const useRemoverDocumento = () => useMutacao(api.removerDocumento, [chaves.documentos]);
export const useLerDocumentos = () => useMutacao(() => api.lerDocumentos(), [chaves.documentos]);
export const useConfirmarConferencia = () => useMutacao(api.confirmarConferencia, [chaves.empresa, chaves.cargos, chaves.areas]);
export const useDefinirCbo = () =>
  useMutacao(({ cargoId, cboId }: { cargoId: string; cboId: string }) => api.definirCboDoCargo(cargoId, cboId), [chaves.cargos]);

export const useGerarModelo = () => useMutacao(api.gerarModeloComIa, [chaves.cargos, chaves.competencias, chaves.hierarquia]);
export const useCriarModeloEmBranco = () =>
  useMutacao(
    ({ empresaId, cargoId, versaoAnterior }: { empresaId: string; cargoId: string; versaoAnterior: number }) =>
      api.criarModeloEmBranco(empresaId, cargoId, versaoAnterior),
    [chaves.cargos],
  );
export const useAbrirNovaVersao = () => useMutacao(api.abrirNovaVersao, [chaves.cargos]);
export const useApagarModelo = () => useMutacao(api.apagarModeloDoCargo, [chaves.cargos, chaves.modelos]);

/** Mutações do editor de um modelo: todas recarregam o modelo aberto. */
export function useEditorModelo(modeloId: string) {
  const modelo = chaves.modelo(modeloId);
  return {
    mudarPeso: useMutacao(({ cardId, peso }: { cardId: string; peso: api.Peso }) => api.mudarPeso(cardId, peso), [modelo]),
    salvarRubrica: useMutacao(
      ({ rubricaId, texto }: { rubricaId: string; texto: string }) => api.salvarRubrica(rubricaId, texto),
      [modelo],
    ),
    removerCard: useMutacao(api.removerCard, [modelo]),
    adicionarCard: useMutacao(api.adicionarCard, [modelo, chaves.competencias, chaves.hierarquia]),
    // A classificação é da competência: vale para todos os modelos que a usam.
    classificar: useMutacao(
      ({ competenciaId, classificacao }: { competenciaId: string; classificacao: api.Classificacao }) =>
        api.classificarCompetencia(competenciaId, classificacao),
      [chaves.modelos, chaves.competencias, chaves.hierarquia],
    ),
    aprovar: useMutacao(() => api.aprovarModelo(modeloId), [modelo, chaves.cargos]),
    descartar: useMutacao(() => api.descartarRascunho(modeloId), [chaves.cargos]),
  };
}

export const useConvidarLider = () => useMutacao(api.convidarLider, [chaves.lideres]);

/** Progresso nos quatro passos, a partir das consultas que as telas já fazem (cache compartilhado). */
export function useProgressoRh() {
  const documentos = useDocumentos();
  const empresa = useEmpresa();
  const cargos = useCargos();
  const lideres = useLideres();
  const carregando = documentos.isLoading || empresa.isLoading || cargos.isLoading || lideres.isLoading;

  const listaCargos = cargos.data ?? [];
  const progresso = calcularProgresso({
    documentosLidos: (documentos.data ?? []).filter((d) => d.status_extracao === "lido").length,
    temMissaoOuValores: !!(empresa.data?.missao || empresa.data?.valores),
    totalCargos: listaCargos.length,
    cargosAprovados: listaCargos.filter((c) => c.modelos_cargo.some((m) => m.status === "aprovado")).length,
    totalLideres: lideres.data?.length ?? 0,
  });
  return { carregando, ...progresso };
}
