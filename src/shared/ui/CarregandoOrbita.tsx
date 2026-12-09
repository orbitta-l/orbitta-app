// Animação de carregamento de todas as páginas: um planeta orbitando uma estrela
// (tema espaço, docs/identidade-visual.md). Só transform; com movimento
// reduzido, o planeta fica parado no alto da órbita.

import { cn } from "@/lib/utils";

const TAMANHOS = {
  pagina: { caixa: "h-20 w-20", estrela: "h-5 w-5", planeta: "h-3 w-3" },
  bloco: { caixa: "h-12 w-12", estrela: "h-3 w-3", planeta: "h-2 w-2" },
} as const;

export function CarregandoOrbita({
  texto = "Carregando...",
  tamanho = "bloco",
  className,
}: {
  texto?: string;
  tamanho?: keyof typeof TAMANHOS;
  className?: string;
}) {
  const t = TAMANHOS[tamanho];
  return (
    <div className={cn("flex flex-col items-center justify-center gap-4", className)} role="status" aria-live="polite">
      <div className={cn("relative", t.caixa)} aria-hidden="true">
        <span className="absolute inset-0 rounded-full border border-dashed border-primary/30" />
        <span
          className={cn(
            "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-marca-cobre shadow-[0_0_16px_4px_rgba(224,159,125,0.55)]",
            t.estrela,
          )}
        />
        <span className="absolute inset-0 animate-orbitar motion-reduce:animate-none">
          <span className={cn("absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-background", t.planeta)} />
        </span>
      </div>
      <span className="text-sm text-muted-foreground">{texto}</span>
    </div>
  );
}

/** Tela inteira enquanto a página ou a sessão carregam. */
export function CarregandoTela({ texto }: { texto?: string }) {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <CarregandoOrbita tamanho="pagina" texto={texto} />
    </div>
  );
}
