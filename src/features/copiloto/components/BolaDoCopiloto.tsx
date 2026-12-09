// Bola do copiloto no canto da tela, com o símbolo do ORBITTA (o foguete): o
// líder abre o copiloto quando precisa, em qualquer tela da área dele. Não
// aparece na avaliação comportamental, que tem a barra de envio embaixo.

import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCopiloto } from "../CopilotoProvider";

const ROTA_SEM_BOLA = /^\/lider\/avaliacoes\/[^/]+/;

/** Só o símbolo, recortado em círculo. Usado na bola e no cabeçalho do painel. */
export function SimboloDoCopiloto({ className }: { className?: string }) {
  return <img src="/logobr.png" alt="" aria-hidden="true" className={cn("rounded-full object-cover", className)} />;
}

export function BolaDoCopiloto() {
  const { perfis } = useAuth();
  const { pathname } = useLocation();
  const { abrir } = useCopiloto();

  const naAreaDoLider = pathname === "/lider" || pathname.startsWith("/lider/");
  if (!perfis.includes("lider") || !naAreaDoLider || ROTA_SEM_BOLA.test(pathname)) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => abrir()}
          aria-label="Abrir o copiloto"
          className={cn(
            "fixed bottom-4 right-4 z-40 h-14 w-14 rounded-full shadow-lg ring-2 ring-white/20 md:bottom-6 md:right-6",
            "outline-none transition-transform duration-200 hover:scale-105 focus-visible:ring-4 focus-visible:ring-marca-cobre",
            "motion-reduce:transition-none motion-reduce:hover:scale-100",
          )}
        >
          <SimboloDoCopiloto className="h-full w-full" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="left">Copiloto</TooltipContent>
    </Tooltip>
  );
}
