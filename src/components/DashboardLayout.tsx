// Layout das telas logadas. No computador, barra lateral flutuante e recolhível;
// no celular, uma barra no topo com o menu numa gaveta (o líder vai usar o
// copiloto pelo celular). A cor da barra e dos cabeçalhos segue o perfil da
// área (src/shared/ui/tema.ts).

import { CSSProperties, ReactNode, useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/shared/ui/Logo";
import { useTemaDoPerfil } from "@/shared/ui/tema";
import { Sidebar } from "./Sidebar";
import { ContaNoTopo } from "./ContaNoTopo";
import { LARGURA_BARRA, useBarraRecolhida } from "./barraLateral";

interface DashboardLayoutProps {
  children: ReactNode;
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [recolhida, alternar] = useBarraRecolhida();
  const tema = useTemaDoPerfil();
  // Recuo do conteúdo (e de barras fixas das páginas) igual à largura da barra.
  const estilo = { "--largura-barra": recolhida ? LARGURA_BARRA.recolhida : LARGURA_BARRA.expandida } as CSSProperties;

  return (
    <div data-perfil={tema} style={estilo} className="min-h-screen w-full bg-background">
      <Sidebar modo="fixa" recolhida={recolhida} aoAlternar={alternar} />

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-tema px-4 md:hidden">
        <Logo cor="tema" className="h-7 w-28" />
        <div className="flex items-center gap-1">
          <ContaNoTopo compacto />
          <Sheet open={menuAberto} onOpenChange={setMenuAberto}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-tema-texto hover:bg-tema-texto/10 hover:text-tema-texto" aria-label="Abrir menu">
                <Menu className="h-6 w-6" strokeWidth={1.5} />
              </Button>
            </SheetTrigger>
            {/* A gaveta abre num portal, fora do wrapper: repete o perfil para herdar as cores. */}
            <SheetContent side="left" data-perfil={tema} className="w-72 border-0 p-0">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Sidebar modo="gaveta" aoNavegar={() => setMenuAberto(false)} />
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="w-full pt-4 md:pl-[var(--largura-barra)]">
        {/* A barra lateral não tem "Sair": a conta fica aqui, no topo da página. */}
        <div className="hidden justify-end px-6 pb-2 md:flex">
          <ContaNoTopo />
        </div>
        {children}
      </main>
    </div>
  );
};
