// Peças comuns das páginas novas: cabeçalho, carregando e erro com caminho de volta (RNF03).

import type { ReactNode } from "react";
import { AlertTriangle, Loader2, LogIn, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErroSessaoExpirada } from "@/shared/lib/erros";
import { useEntrarDeNovo } from "./useAvisoDeErro";

export function CabecalhoPagina({ titulo, descricao, acoes }: { titulo: string; descricao?: string; acoes?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">{titulo}</h1>
        {descricao && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </header>
  );
}

export function Carregando({ texto = "Carregando..." }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground" role="status">
      <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
      <span className="text-sm">{texto}</span>
    </div>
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
