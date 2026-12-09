// Conta e saída das áreas com barra lateral (líder e liderado). A barra
// lateral não tem "Sair": ele fica aqui, no topo da página (no celular, só o
// ícone, na faixa do topo).

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useSair } from "@/features/auth/useSair";

export function ContaNoTopo({ compacto = false, className }: { compacto?: boolean; className?: string }) {
  const { pessoa, profile } = useAuth();
  const sair = useSair();
  const nome = pessoa?.nome || profile?.nome || "";

  if (compacto) {
    return (
      <Button
        variant="ghost"
        size="icon"
        onClick={sair}
        aria-label="Sair"
        className={cn("text-tema-texto hover:bg-tema-texto/10 hover:text-tema-texto", className)}
      >
        <LogOut className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </Button>
    );
  }

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {nome && <span className="max-w-[16rem] truncate text-sm text-muted-foreground">{nome}</span>}
      <Button variant="outline" size="sm" onClick={sair} className="gap-2">
        <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        Sair
      </Button>
    </div>
  );
}
