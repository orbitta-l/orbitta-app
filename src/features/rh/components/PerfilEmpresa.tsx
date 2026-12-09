// Perfil da empresa no canto superior esquerdo das telas do RH (que não têm
// barra lateral): empresa, pessoa e e-mail à vista, o botão Sair visível e,
// para quem tem outro perfil, atalhos para as outras áreas.

import { Link } from "react-router-dom";
import { Building2, Home, LogOut, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { useSair } from "@/features/auth/useSair";

const OUTRAS_AREAS = [
  { perfil: "lider", rotulo: "Painel do líder", rota: "/lider", icone: Users },
  { perfil: "liderado", rotulo: "Início do liderado", rota: "/liderado", icone: Home },
] as const;

export function PerfilEmpresa({ className }: { className?: string }) {
  const { empresa, pessoa, profile, perfis } = useAuth();
  const sair = useSair();
  const nome = pessoa?.nome || profile?.nome || "Usuário";
  const email = pessoa?.email || profile?.email || "";
  const outrasAreas = OUTRAS_AREAS.filter((a) => perfis.includes(a.perfil));

  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <div className="flex min-w-0 items-center gap-3 rounded-full border bg-card py-1.5 pl-1.5 pr-4 shadow-sm">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-tema to-tema-2 text-tema-texto">
          <Building2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-subtitulo text-base leading-tight">{empresa?.nome ?? "Empresa"}</span>
          <span className="block truncate text-xs text-muted-foreground">
            <span>{nome}</span>
            {email && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{email}</span>
              </>
            )}
          </span>
        </span>
      </div>

      {outrasAreas.map((area) => (
        <Button key={area.rota} asChild variant="ghost" size="sm" className="gap-2">
          <Link to={area.rota}>
            <area.icone className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {area.rotulo}
          </Link>
        </Button>
      ))}

      <Button variant="outline" size="sm" onClick={sair} className="gap-2">
        <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        Sair
      </Button>
    </div>
  );
}
