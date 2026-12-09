// Preferência da barra lateral (expandida ou compacta), guardada no navegador
// para valer em todas as telas e depois de recarregar.

import { useCallback, useState } from "react";

export const CHAVE_BARRA_RECOLHIDA = "orbitta:barra-recolhida";

/** Larguras ocupadas pela barra (painel + margem), usadas no recuo do conteúdo. */
export const LARGURA_BARRA = { expandida: "17.5rem", recolhida: "5.5rem" } as const;

interface Armazenamento {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazenamentoDoNavegador(): Armazenamento | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function lerRecolhida(storage: Armazenamento | null): boolean {
  try {
    return storage?.getItem(CHAVE_BARRA_RECOLHIDA) === "true";
  } catch {
    return false;
  }
}

export function gravarRecolhida(storage: Armazenamento | null, recolhida: boolean): void {
  try {
    storage?.setItem(CHAVE_BARRA_RECOLHIDA, String(recolhida));
  } catch {
    // Sem armazenamento (modo privado, bloqueio): a escolha vale só nesta tela.
  }
}

export function useBarraRecolhida(): [boolean, () => void] {
  const [recolhida, setRecolhida] = useState(() => lerRecolhida(armazenamentoDoNavegador()));
  const alternar = useCallback(() => {
    setRecolhida((atual) => {
      const nova = !atual;
      gravarRecolhida(armazenamentoDoNavegador(), nova);
      return nova;
    });
  }, []);
  return [recolhida, alternar];
}
