// Logotipo do ORBITTA. O arquivo é branco (para fundos escuros); em fundo claro,
// a mesma forma é pintada de azul da marca por máscara, sem um segundo arquivo.

import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";

export function Logo({ cor = "azul", className }: { cor?: "azul" | "branco" | "tema"; className?: string }) {
  if (cor === "branco") return <img src={logo} alt="ORBITTA" className={cn("h-8", className)} />;
  return (
    <span
      role="img"
      aria-label="ORBITTA"
      className={cn("block h-8 w-32", cor === "tema" ? "bg-tema-texto" : "bg-marca-azul", className)}
      style={{
        WebkitMask: `url(${logo}) center / contain no-repeat`,
        mask: `url(${logo}) center / contain no-repeat`,
      }}
    />
  );
}
