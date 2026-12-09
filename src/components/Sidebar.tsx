import {
  Home,
  Users,
  ClipboardCheck,
  LogOut,
  Settings,
  Mail,
  FileText,
  ListChecks,
  Layers,
  UserPlus,
  Route,
  SquareKanban,
  House,
  ChartColumn,
  BookUser,
  Building2,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Logo } from "@/shared/ui/Logo";
import { useAuth } from "@/context/AuthContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { getCargoNameById } from "@/utils/cargoUtils";
import type { Perfil } from "@/features/auth/sessao";
import { NOME_DO_PERFIL, useSair } from "@/features/auth/useSair";
import { useTemaDoPerfil } from "@/shared/ui/tema";
import { CartaoLiderado } from "./CartaoLiderado";
import { FotoDaConta } from "@/features/perfil/components/FotoDaConta";
import { AlternarTema } from "@/shared/ui/AlternarTema";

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

// Liderado que só existe no esquema antigo: a página antiga dele.
const menuAntigoLiderado: ItemMenu[] = [{ to: "/dashboard-liderado", icon: Home, label: "Meu desenvolvimento" }];

// Menu do esquema novo, montado pelos perfis da pessoa (RF01).
const MENU_POR_PERFIL: Record<Perfil, ItemMenu[]> = {
  rh: [
    { to: "/rh", icon: Home, label: "Visão geral" },
    { to: "/rh/documentos", icon: FileText, label: "Documentos" },
    { to: "/rh/conferencia", icon: ListChecks, label: "Conferência" },
    { to: "/rh/cargos", icon: Layers, label: "Cargos e modelos" },
    { to: "/rh/lideres", icon: UserPlus, label: "Líderes" },
  ],
  // Área do líder técnico (ADR 0015), nesta ordem.
  lider: [
    { to: "/lider", icon: House, label: "Início" },
    { to: "/lider/time", icon: Users, label: "Time" },
    { to: "/lider/avaliacoes", icon: ClipboardCheck, label: "Avaliações" },
    { to: "/lider/desempenho", icon: ChartColumn, label: "Desempenho" },
    { to: "/lider/album", icon: BookUser, label: "Álbum de talentos" },
    { to: "/lider/configuracoes", icon: Settings, label: "Configurações" },
  ],
  liderado: [
    { to: "/liderado", icon: Home, label: "Início" },
    { to: "/liderado/cards", icon: SquareKanban, label: "Meus cards" },
    { to: "/liderado/trilha", icon: Route, label: "Trilha" },
    { to: "/liderado/autoavaliacao", icon: ClipboardCheck, label: "Autoavaliação" },
  ],
  diretoria: [],
};

// Telas de entrada só ficam marcadas na própria rota, não nas filhas.
const ROTAS_DE_ENTRADA = ["/dashboard-lider", "/rh", "/lider", "/liderado"];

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

const FOCO = "outline-none focus-visible:ring-2 focus-visible:ring-tema-texto/60";
const INATIVO = "text-tema-texto/85 hover:bg-tema-texto/10 hover:text-tema-texto";
const ATIVO = "bg-tema-ativo font-medium text-tema-ativo-texto shadow-sm";

function classesDoItem(compacta: boolean, ativo = false) {
  return cn(
    "flex items-center text-sm transition-colors duration-200",
    FOCO,
    compacta ? "h-11 w-11 justify-center rounded-full" : "w-full gap-3 rounded-full px-4 py-2.5",
    ativo ? ATIVO : INATIVO,
  );
}

/** No modo compacto, o item só com ícone ganha o nome numa dica ao lado. */
function ComDica({ compacta, rotulo, children }: { compacta: boolean; rotulo: string; children: ReactNode }) {
  if (!compacta) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{rotulo}</TooltipContent>
    </Tooltip>
  );
}

function ItemDaBarra({ item, compacta, aoNavegar, contador = 0 }: { item: ItemMenu; compacta: boolean; aoNavegar?: () => void; contador?: number }) {
  // Contador (ex.: avaliações pendentes) entra no nome acessível, não só na cor.
  const rotulo = contador > 0 ? `${item.label}, ${contador} ${contador === 1 ? "pendente" : "pendentes"}` : item.label;
  return (
    <ComDica compacta={compacta} rotulo={rotulo}>
      <NavLink
        to={item.to}
        onClick={aoNavegar}
        end={ROTAS_DE_ENTRADA.includes(item.to)}
        aria-label={compacta || contador > 0 ? rotulo : undefined}
        className={({ isActive }) => cn(classesDoItem(compacta, isActive), "relative")}
      >
        <item.icon className="h-5 w-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        {!compacta && <span>{item.label}</span>}
        {contador > 0 &&
          (compacta ? (
            <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-marca-cobre ring-2 ring-tema" aria-hidden="true" />
          ) : (
            <span className="ml-auto rounded-full bg-marca-cobre px-2 py-0.5 text-xs font-semibold text-marca-preto" aria-hidden="true">
              {contador}
            </span>
          ))}
      </NavLink>
    </ComDica>
  );
}

interface SidebarProps {
  /** "fixa": barra lateral do computador; "gaveta": dentro do menu do celular. */
  modo?: "fixa" | "gaveta";
  /** Chamado ao escolher um item (fecha o menu do celular). */
  aoNavegar?: () => void;
  /** Só no modo "fixa": barra compacta, só com ícones. */
  recolhida?: boolean;
  /** Só no modo "fixa": alterna entre expandida e compacta. */
  aoAlternar?: () => void;
  /** Contadores por rota do menu (ex.: { "/lider/avaliacoes": 2 }). */
  contadores?: Record<string, number>;
}

export const Sidebar = ({ modo = "fixa", aoNavegar, recolhida = false, aoAlternar, contadores = {} }: SidebarProps) => {
  const { profile, pessoa, perfis, empresa } = useAuth();
  const sair = useSair(aoNavegar);
  const compacta = modo === "fixa" && recolhida;
  const tema = useTemaDoPerfil();

  const userName = pessoa?.nome || profile?.nome || "Usuário";
  const userEmail = pessoa?.email || profile?.email || "email@exemplo.com";
  const userCargo = pessoa
    ? perfis.map((p) => NOME_DO_PERFIL[p]).join(" · ")
    : profile?.id_cargo ? getCargoNameById(profile.id_cargo) : "N/A";
  const liderAntigo = !pessoa && profile?.role !== "LIDERADO";
  const itensMenu = pessoa ? perfis.flatMap((p) => MENU_POR_PERFIL[p]) : liderAntigo ? navItems : menuAntigoLiderado;
  // Configurações só existe nas telas antigas do líder por enquanto.
  const mostrarConfiguracoes = liderAntigo;

  // Botão de recolher no canto superior da própria barra, discreto até receber
  // o ponteiro ou o foco. A gaveta do celular não tem.
  const botaoAlternar =
    modo === "fixa" && aoAlternar ? (
      <ComDica compacta={compacta} rotulo={compacta ? "Expandir menu" : "Recolher menu"}>
        <button
          type="button"
          onClick={aoAlternar}
          aria-label={compacta ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!compacta}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200",
            compacta
              ? // Fora da pílula, sobre o fundo da página: discreto até receber o ponteiro ou o foco.
                "border border-border/60 bg-card/70 text-foreground/45 hover:bg-card hover:text-foreground focus-visible:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
              : cn("text-tema-texto/45 hover:bg-tema-texto/10 hover:text-tema-texto focus-visible:text-tema-texto", FOCO),
          )}
        >
          {compacta ? (
            <PanelLeftOpen className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </ComDica>
    ) : null;

  const conteudo = (
    <aside
      className={cn(
        "relative flex flex-col overflow-hidden bg-gradient-to-b from-tema to-tema-2 text-tema-texto",
        modo === "gaveta" && "h-full w-full",
        modo === "fixa" && !compacta && "h-full w-64 rounded-3xl shadow-lg",
        // Compacta: uma pílula do tamanho dos ícones, não a altura toda da tela.
        compacta && "max-h-[calc(100vh-1.5rem)] w-16 items-center overflow-y-auto rounded-[2rem] py-3 shadow-lg",
      )}
    >
      {!compacta && (
        <>
          <OrbitaDecorativa />
          <div className="relative flex h-16 items-center justify-center px-4">
            <Logo cor="tema" className="h-8 w-36" />
            {botaoAlternar && <div className="absolute right-2 top-2">{botaoAlternar}</div>}
          </div>

          {/* Área do liderado: cartão próprio. Líder (e telas antigas) seguem com o cartão de antes. */}
          {tema === "liderado" ? (
            <CartaoLiderado nome={userName} email={userEmail} />
          ) : (
            <div className="relative mx-3 mb-2 flex flex-col items-center rounded-2xl bg-tema-texto/10 p-4 text-center">
              <FotoDaConta
                nome={userName}
                className="mb-2 h-12 w-12 rounded-full bg-tema-ativo ring-2 ring-tema-brilho ring-offset-2 ring-offset-tema"
                classeDasIniciais="text-lg text-tema-ativo-texto"
              />
              <p className="mb-0.5 max-w-full truncate text-base font-semibold">{userName}</p>
              <div className="mb-2 flex max-w-full items-center gap-1 text-xs text-tema-suave">
                <Mail className="h-3 w-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span className="truncate">{userEmail}</span>
              </div>
              <span className="rounded-full border border-tema-texto/25 px-2.5 py-0.5 text-xs font-medium">{userCargo}</span>
              {perfis.includes("rh") && empresa?.nome && (
                <span className="mt-2 flex max-w-full items-center gap-1 text-xs text-tema-suave">
                  <Building2 className="h-3 w-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">{empresa.nome}</span>
                </span>
              )}
            </div>
          )}
        </>
      )}

      <nav
        // Compacta: os ícones com o mesmo espaço entre si e até as bordas da pílula.
        className={cn("relative flex flex-col", compacta ? "items-center gap-3 px-2.5" : "flex-1 gap-1 overflow-y-auto p-3")}
        aria-label="Menu principal"
      >
        {itensMenu.map((item) => (
          <ItemDaBarra key={item.to} item={item} compacta={compacta} aoNavegar={aoNavegar} contador={contadores[item.to] ?? 0} />
        ))}
      </nav>

      {/* Rodapé: Configurações (só nas telas antigas), tema escuro e Sair, a única saída da conta em todas as áreas. */}
      <div className={cn("relative flex flex-col gap-1", compacta ? "mt-3 items-center gap-3 px-2.5" : "border-t border-tema-texto/15 p-3")}>
        {mostrarConfiguracoes && (
          <ItemDaBarra item={{ to: "/settings", icon: Settings, label: "Configurações" }} compacta={compacta} aoNavegar={aoNavegar} />
        )}
        <AlternarTema compacta={compacta} className={classesDoItem(compacta)} />
        <ComDica compacta={compacta} rotulo="Sair">
          <button type="button" onClick={sair} aria-label="Sair" className={classesDoItem(compacta)}>
            <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            {!compacta && <span>Sair</span>}
          </button>
        </ComDica>
      </div>
    </aside>
  );

  if (modo === "gaveta") return conteudo;

  // Computador: painel flutuante. Expandido ocupa a altura (com margem), com o
  // botão de recolher no canto de cima; compacto vira uma pílula centrada na
  // vertical, só do tamanho dos ícones, com o botão de expandir logo acima dela.
  return (
    <div
      className={cn(
        "fixed left-3 z-20 hidden md:block",
        compacta ? "top-1/2 -translate-y-1/2" : "bottom-3 top-3",
      )}
    >
      {compacta ? (
        <div className="flex w-16 flex-col items-center gap-2">
          {botaoAlternar}
          {conteudo}
        </div>
      ) : (
        conteudo
      )}
    </div>
  );
};
