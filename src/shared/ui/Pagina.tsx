// Peças comuns das páginas novas: cabeçalho, carregando e erro com caminho de volta (RNF03).

import type { ReactNode } from "react";
import { AlertTriangle, LogIn, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErroSessaoExpirada } from "@/shared/lib/erros";
import { useEntrarDeNovo } from "./useAvisoDeErro";
import { CarregandoOrbita } from "./CarregandoOrbita";
import { CabecalhoEspacial } from "./CabecalhoEspacial";

/** Faixa do cabeçalho na cor do tema do perfil, com título, descrição e ações. */
export function CabecalhoPagina({ titulo, descricao, saudacao, acoes }: { titulo: string; descricao?: string; saudacao?: string; acoes?: ReactNode }) {
  return (
    <CabecalhoEspacial compacto className="mb-8" saudacao={saudacao} titulo={titulo} descricao={descricao}>
      {acoes}
    </CabecalhoEspacial>
  );
}

export function Carregando({ texto = "Carregando..." }: { texto?: string }) {
  return (
    <CarregandoOrbita texto={texto} className="py-16" />
  );
}

export function ErroCarregamento({ erro, tentarDeNovo }: { erro: unknown; tentarDeNovo?: () => void }) {
  const entrarDeNovo = useEntrarDeNovo();
  const sessaoVencida = erro instanceof ErroSessaoExpirada;
  return (
    <Card className="flex flex-col items-center gap-3 p-8 text-center" role="alert">
      <AlertTriangle className="h-6 w-6 text-destructive" strokeWidth={1.5} aria-hidden="true" />
      <p className="text-sm text-foreground">{erro instanceof Error ? erro.message : "Não foi possível carregar os dados."}</p>
      {sessaoVencida ? (
        <Button variant="destaque" size="sm" onClick={() => void entrarDeNovo()} className="gap-2">
          <LogIn className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Entrar de novo
        </Button>
      ) : tentarDeNovo && (
        <Button variant="outline" size="sm" onClick={tentarDeNovo} className="gap-2">
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Tentar de novo
        </Button>
      )}
    </Card>
  );
}

/** Renderiza carregando, erro ou o conteúdo de uma consulta do TanStack Query. */
export function Consulta<T>({
  consulta,
  children,
}: {
  consulta: { data: T | undefined; isLoading: boolean; error: unknown; refetch: () => unknown };
  children: (dados: T) => ReactNode;
}) {
  if (consulta.isLoading) return <Carregando />;
  if (consulta.error || consulta.data === undefined) {
    return <ErroCarregamento erro={consulta.error} tentarDeNovo={() => consulta.refetch()} />;
  }
  return <>{children(consulta.data)}</>;
}
