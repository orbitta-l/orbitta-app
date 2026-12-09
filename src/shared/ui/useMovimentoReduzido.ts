import { useEffect, useState } from "react";

/** Verdadeiro quando a pessoa pediu "reduzir movimento" no sistema: animações SMIL ficam paradas. */
export function useMovimentoReduzido() {
  const [reduzido, setReduzido] = useState(false);
  useEffect(() => {
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduzido(consulta.matches);
    const mudar = (e: MediaQueryListEvent) => setReduzido(e.matches);
    consulta.addEventListener("change", mudar);
    return () => consulta.removeEventListener("change", mudar);
  }, []);
  return reduzido;
}
