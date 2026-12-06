import { Home, Users, ClipboardCheck, LogOut, Settings, Mail, FileText, ListChecks, Layers, UserPlus, type LucideIcon } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import logo from "@/assets/logo.png";
import { useAuth } from "@/context/AuthContext";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { getCargoNameById } from "@/utils/cargoUtils";
import { Badge } from "./ui/badge"; // Importando Badge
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
  liderado: [{ to: "/liderado", icon: Home, label: "Início" }],
  diretoria: [],
};

const NOME_DO_PERFIL: Record<Perfil, string> = {
  rh: "RH",
  lider: "Líder técnico",
  liderado: "Liderado",
  diretoria: "Diretoria",
};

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
        "bg-sidebar flex flex-col",
        modo === "fixa"
          ? "fixed left-0 top-0 z-20 hidden h-screen w-56 border-r border-sidebar-border md:flex"
          : "h-full w-full",
      )}
    >
      {/* Logo Section (Top) */}
      <div className="relative flex items-center justify-center h-16 border-b border-sidebar-border px-4">
        <img src={logo} alt="ORBITTA Logo" className="h-8 transition-transform duration-300 hover:scale-105" />
      </div>

      {/* Profile Block - Centralizado e Reduzido */}
      <div className="p-4 border-b border-sidebar-border/50 flex flex-col items-center text-center transition-all duration-300 hover:bg-sidebar-accent/10">
        
        {/* Avatar Reduzido */}
        <Avatar className="w-12 h-12 mb-2 transition-transform duration-300 hover:scale-105">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-lg">
                {getInitials(userName)}
            </AvatarFallback>
        </Avatar>
        
        {/* Nome Centralizado */}
        <p className="text-base font-semibold text-sidebar-foreground truncate max-w-full mb-1">{userName}</p>
        
        {/* E-mail Opaco */}
        <div className="flex items-center gap-1 text-sm text-sidebar-foreground/60 mb-2">
            <Mail className="w-3 h-3" />
            <span className="truncate">{userEmail}</span>
        </div>
        
        {/* Cargo em Badge Sutil */}
        <Badge 
            variant="secondary" 
            className="text-xs font-medium bg-sidebar-accent/50 text-sidebar-foreground/80 hover:bg-sidebar-accent/70 transition-colors"
        >
            {userCargo}
        </Badge>
      </div>

      {/* Main Navigation Items */}
      <div className="flex-1 p-3 overflow-y-auto">
        <nav className="space-y-1">
          {itensMenu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={aoNavegar}
              // Telas de entrada só ficam marcadas na própria rota, não nas filhas.
              end={["/dashboard-lider", "/rh", "/lider", "/liderado"].includes(item.to)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-300 w-full", // Aumentado duration para 300ms
                  isActive
                    ? "bg-primary text-primary-foreground font-medium shadow-md"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={cn("w-5 h-5 transition-colors duration-300", isActive ? "text-primary-foreground animate-pulse-sm" : "text-sidebar-foreground/60")} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Section (Settings and Logout) */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        {/* Settings */}
        {mostrarConfiguracoes && (
        <NavLink
          to="/settings"
          onClick={aoNavegar}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 px-3 py-2 w-full rounded-lg transition-all duration-300", // Aumentado duration para 300ms
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )
          }
        >
          {({ isActive }) => (
            <>
              <Settings className={cn("w-5 h-5 text-sidebar-foreground/60 transition-colors duration-300", isActive && "animate-spin-once")} />
              <span>Configurações</span>
            </>
          )}
        </NavLink>
        )}

        {/* Logout (Botão Laranja) */}
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 w-full rounded-lg bg-transparent hover:bg-accent/20 transition-all duration-300 text-accent hover:text-accent-foreground" // Aumentado duration para 300ms
        >
          <LogOut className="w-5 h-5 text-accent transition-colors duration-300" />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
};