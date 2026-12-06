// Layout das telas logadas. No computador, barra lateral fixa; no celular,
// uma barra no topo com o menu numa gaveta (o líder vai usar o copiloto pelo celular).

import { ReactNode, useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import logo from "@/assets/logo.png";
import { Sidebar } from "./Sidebar";

interface DashboardLayoutProps {
  children: ReactNode;
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <div className="min-h-screen w-full bg-background">
      <Sidebar modo="fixa" />

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-sidebar px-4 md:hidden">
        <img src={logo} alt="ORBITTA" className="h-7" />
        <Sheet open={menuAberto} onOpenChange={setMenuAberto}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white" aria-label="Abrir menu">
              <Menu className="h-6 w-6" strokeWidth={1.5} />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-sidebar-border p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Sidebar modo="gaveta" aoNavegar={() => setMenuAberto(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main className="w-full pt-4 md:pl-56">{children}</main>
    </div>
  );
};
