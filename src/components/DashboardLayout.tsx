// Layout das telas logadas. No computador, barra lateral fixa; no celular,
// uma barra no topo com o menu numa gaveta (o líder vai usar o copiloto pelo celular).
// A cor da barra e dos cabeçalhos segue o perfil da área (src/shared/ui/tema.ts).

import { ReactNode, useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/shared/ui/Logo";
import { useTemaDoPerfil } from "@/shared/ui/tema";
import { Sidebar } from "./Sidebar";

interface DashboardLayoutProps {
  children: ReactNode;
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [menuAberto, setMenuAberto] = useState(false);
  const tema = useTemaDoPerfil();

  return (
    <div data-perfil={tema} className="min-h-screen w-full bg-background">
      <Sidebar modo="fixa" />

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-tema px-4 md:hidden">
        <Logo cor="tema" className="h-7 w-28" />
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
      </header>

      <main className="w-full pt-4 md:pl-60">{children}</main>
    </div>
  );
};
