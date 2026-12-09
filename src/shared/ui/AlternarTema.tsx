// Botão do tema escuro, no rodapé da barra lateral. É um botão de alternar
// (aria-pressed): ligado = tema escuro. Na barra recolhida, só o ícone, com dica.

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function AlternarTema({ compacta = false, className }: { compacta?: boolean; className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // O tema só é conhecido depois de montar (lê o navegador).
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  const escuro = montado && resolvedTheme === "dark";
  const Icone = escuro ? Sun : Moon;

  const botao = (
    <button type="button" aria-pressed={escuro} aria-label="Tema escuro" onClick={() => setTheme(escuro ? "light" : "dark")} className={className}>
      <Icone className="h-5 w-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      {!compacta && <span>Tema escuro</span>}
    </button>
  );
  if (!compacta) return botao;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{botao}</TooltipTrigger>
      <TooltipContent side="right">{escuro ? "Voltar ao tema claro" : "Tema escuro"}</TooltipContent>
    </Tooltip>
  );
}
