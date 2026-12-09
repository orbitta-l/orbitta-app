import { Home, Users, ClipboardCheck, LogOut, Settings, Mail, FileText, ListChecks, Layers, UserPlus, Route, type LucideIcon } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { Logo } from "@/shared/ui/Logo";
import { useAuth } from "@/context/AuthContext";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { getCargoNameById } from "@/utils/cargoUtils";
import type { Perfil } from "@/features/auth/sessao";

interface ItemMenu {
  to: string;
  icon: LucideIcon;
  label: string;
}

// Menu das telas antigas (tabela usuario).
const navItems: ItemMenu[] = [
  { to: "/dashboard-lider", icon: Home, label: "Dashboard" },
  { to: "/team", icon: Users, label: "Time" },
  { to: "/evaluation", icon: ClipboardCheck, label: "Avaliação" },
];

// Menu do esquema novo, montado pelos perfis da pessoa (RF01).
const MENU_POR_PERFIL: Record<Perfil, ItemMenu[]> = {
  rh: [
    { to: "/rh", icon: Home, label: "Visão geral" },
    { to: "/rh/documentos", icon: FileText, label: "Documentos" },
    { to: "/rh/conferencia", icon: ListChecks, label: "Conferência" },
    { to: "/rh/cargos", icon: Layers, label: "Cargos e modelos" },
    { to: "/rh/lideres", icon: UserPlus, label: "Líderes" },
  ],
  lider: [
    { to: "/lider", icon: Home, label: "Painel" },
    { to: "/lider/time", icon: Users, label: "Time" },
  ],
  liderado: [
    { to: "/liderado", icon: Home, label: "Início" },
    { to: "/liderado/trilha", icon: Route, label: "Trilha" },
    { to: "/liderado/autoavaliacao", icon: ClipboardCheck, label: "Autoavaliação" },
  ],
  diretoria: [],
};

const NOME_DO_PERFIL: Record<Perfil, string> = {
  rh: "RH",
  lider: "Líder técnico",
  liderado: "Liderado",
  diretoria: "Diretoria",
};

/** Órbitas em traço fino no rodapé da barra: só decoração, nada de texto por cima. */
function OrbitaDecorativa() {
  return (
    <svg
      viewBox="0 0 240 240"
      className="pointer-events-none absolute -bottom-36 -right-36 h-72 w-72 text-tema-texto"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="120" cy="120" r="54" strokeOpacity="0.14" strokeWidth="0.8" />
      <circle cx="120" cy="120" r="84" strokeOpacity="0.1" strokeWidth="0.8" strokeDasharray="2 5" />
      <circle cx="120" cy="120" r="112" strokeOpacity="0.07" strokeWidth="0.8" />
      <circle cx="82" cy="82" r="3" className="fill-tema-brilho" stroke="none" />
      <circle cx="61" cy="61" r="2" fill="currentColor" fillOpacity="0.35" stroke="none" />
    </svg>
  );
}

const getInitials = (name: string) => {
  if (!name) return "U";
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

interface SidebarProps {
  /** "fixa": barra lateral do computador; "gaveta": dentro do menu do celular. */
  modo?: "fixa" | "gaveta";
  /** Chamado ao escolher um item (fecha o menu do celular). */
  aoNavegar?: () => void;
}

export const Sidebar = ({ modo = "fixa", aoNavegar }: SidebarProps) => {
  const navigate = useNavigate();
  const { logout, profile, pessoa, perfis } = useAuth();

  const handleLogout = () => {
    aoNavegar?.();
    logout();
    toast({
      title: "Saindo...",
      description: "Você foi desconectado com sucesso.",
    });
    navigate("/");
  };
  
  const userName = pessoa?.nome || profile?.nome || "Usuário";
  const userEmail = pessoa?.email || profile?.email || 'email@exemplo.com';
  const userCargo = pessoa
    ? perfis.map((p) => NOME_DO_PERFIL[p]).join(" · ")
    : profile?.id_cargo ? getCargoNameById(profile.id_cargo) : 'N/A';
  const itensMenu = pessoa ? perfis.flatMap((p) => MENU_POR_PERFIL[p]) : navItems;
  // Configurações só existe nas telas antigas por enquanto.
  const mostrarConfiguracoes = !pessoa;

  return (
    <aside
      className={cn(
        "relative flex flex-col overflow-hidden bg-gradient-to-b from-tema to-tema-2 text-tema-texto",
        modo === "fixa" ? "fixed left-0 top-0 z-20 hidden h-screen w-60 md:flex" : "h-full w-full",
      )}
    >
      <OrbitaDecorativa />

      <div className="relative flex h-16 items-center justify-center px-4">
        <Logo cor="tema" className="h-8 w-36" />
      </div>

      <div className="relative mx-3 mb-2 flex flex-col items-center rounded-2xl bg-tema-texto/10 p-4 text-center">
        <Avatar className="mb-2 h-12 w-12 ring-2 ring-tema-brilho ring-offset-2 ring-offset-tema">
          <AvatarFallback className="bg-tema-ativo text-lg font-semibold text-tema-ativo-texto">{getInitials(userName)}</AvatarFallback>
        </Avatar>
        <p className="mb-0.5 max-w-full truncate text-base font-semibold">{userName}</p>
        <div className="mb-2 flex max-w-full items-center gap-1 text-xs text-tema-suave">
          <Mail className="h-3 w-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">{userEmail}</span>
        </div>
        <span className="rounded-full border border-tema-texto/25 px-2.5 py-0.5 text-xs font-medium">{userCargo}</span>
      </div>

      <nav className="relative flex-1 space-y-1 overflow-y-auto p-3" aria-label="Menu principal">
        {itensMenu.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={aoNavegar}
            // Telas de entrada só ficam marcadas na própria rota, não nas filhas.
            end={["/dashboard-lider", "/rh", "/lider", "/liderado"].includes(item.to)}
            className={({ isActive }) =>
              cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-tema-texto/60",
                isActive ? "bg-tema-ativo font-medium text-tema-ativo-texto shadow-sm" : "text-tema-texto/85 hover:bg-tema-texto/10 hover:text-tema-texto",
              )
            }
          >
            <item.icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="relative space-y-1 border-t border-tema-texto/15 p-3">
        {mostrarConfiguracoes && (
          <NavLink
            to="/settings"
            onClick={aoNavegar}
            className={({ isActive }) =>
              cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200",
                isActive ? "bg-tema-ativo font-medium text-tema-ativo-texto" : "text-tema-texto/85 hover:bg-tema-texto/10",
              )
            }
          >
            <Settings className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>Configurações</span>
          </NavLink>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-tema-texto/85 outline-none transition-colors duration-200 hover:bg-tema-texto/10 hover:text-tema-texto focus-visible:ring-2 focus-visible:ring-tema-texto/60"
        >
          <LogOut className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
};