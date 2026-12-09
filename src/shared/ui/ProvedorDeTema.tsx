// Tema claro ou escuro (next-themes): no primeiro acesso segue o sistema; a
// escolha do botão fica salva no navegador. A classe "dark" vai no <html>.

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";

export const CHAVE_DO_TEMA = "orbitta-tema";

export function ProvedorDeTema({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey={CHAVE_DO_TEMA} disableTransitionOnChange>
      {children}
    </ThemeProvider>
  );
}
