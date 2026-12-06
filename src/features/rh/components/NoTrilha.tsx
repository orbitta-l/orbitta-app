// Nó da trilha de cargos: o nível na carreira num círculo, ligado ao próximo
// por uma linha vertical. Mostra a progressão do cargo de entrada ao topo.

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function NoTrilha({ nivel, ultimo, destaque, children }: {
  nivel: number | string;
  ultimo?: boolean;
  destaque?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="relative flex gap-4">
      <div className="flex flex-col items-center" aria-hidden="true">
        <span
          className={cn(
            "z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 bg-background text-sm font-semibold",
            destaque ? "border-primary text-primary" : "border-border text-muted-foreground",
          )}
        >
          {nivel}
        </span>
        {!ultimo && <span className="w-px flex-1 bg-border" />}
      </div>
      <div className="min-w-0 flex-1 pb-6">{children}</div>
    </li>
  );
}
