// Barra fixa no rodapé da tela para a ação principal (confirmar, aprovar),
// sempre visível em formulários longos, com o estado ao lado.

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function BarraDeAcoes({ estado, className, children }: { estado?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 -mx-4 mt-8 border-t bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:-mx-6 sm:px-6 sm:py-4",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-muted-foreground" aria-live="polite">{estado}</div>
        <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div>
      </div>
    </div>
  );
}
