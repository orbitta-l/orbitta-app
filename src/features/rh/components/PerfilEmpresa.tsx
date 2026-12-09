// Perfil da empresa no canto superior esquerdo das telas do RH (que não têm
// barra lateral): empresa e pessoa no gatilho; no menu, a conta, atalhos para
// as outras áreas da pessoa e a saída.

import { Link } from "react-router-dom";
import { Building2, ChevronDown, Home, LogOut, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NOME_DO_PERFIL, useSair } from "@/features/auth/useSair";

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
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "group flex min-w-0 items-center gap-3 rounded-full border bg-card py-1.5 pl-1.5 pr-4 text-left shadow-sm outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-marca-cobre",
          className,
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-tema to-tema-2 text-tema-texto">
          <Building2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-subtitulo text-base leading-tight">{empresa?.nome ?? "Empresa"}</span>
          <span className="block truncate text-xs text-muted-foreground">{nome}</span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
      </DropdownMenuTrigger>

      {/* O menu abre num portal, fora do wrapper: repete o perfil para herdar as cores. */}
      <DropdownMenuContent data-perfil="rh" align="start" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{nome}</p>
          {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
          <p className="mt-1 text-xs text-muted-foreground">{perfis.map((p) => NOME_DO_PERFIL[p]).join(" · ")}</p>
        </DropdownMenuLabel>

        {outrasAreas.length > 0 && (
          <>
            <DropdownMenuSeparator />
            {outrasAreas.map((area) => (
              <DropdownMenuItem key={area.rota} asChild className="gap-2">
                <Link to={area.rota}>
                  <area.icone className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  {area.rotulo}
                </Link>
              </DropdownMenuItem>
            ))}
          </>
        )}

        <DropdownMenuSeparator />
        {/* onClick (e não onSelect): o Radix já converte Enter e Espaço em clique. */}
        <DropdownMenuItem onClick={sair} className="gap-2">
          <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
