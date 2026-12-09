import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { CarregandoTela } from "./shared/ui/CarregandoOrbita";
import { DashboardLayout } from "./components/DashboardLayout";
import type { Perfil } from "./features/auth/sessao";
import { queryClient } from "./shared/lib/queryClient";

// Cada página vira um arquivo separado, baixado só quando é aberta.
const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const SetNewPassword = lazy(() => import("./pages/SetNewPassword"));
const Settings = lazy(() => import("./pages/Settings"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Home = lazy(() => import("./pages/Home"));
const Team = lazy(() => import("./pages/Team"));
const MemberDetail = lazy(() => import("./pages/MemberDetail"));
const Compare = lazy(() => import("./pages/Compare"));
const EvaluationList = lazy(() => import("./pages/EvaluationList"));
const Evaluation = lazy(() => import("./pages/Evaluation"));
const DashboardLiderado = lazy(() => import("./pages/DashboardLiderado"));

// Esquema novo (docs/plano-implementacao.md, fluxos do RH, do líder e do cadastro).
const RhInicio = lazy(() => import("./features/rh/pages/RhInicio"));
const RhDocumentos = lazy(() => import("./features/rh/pages/RhDocumentos"));
const RhConferencia = lazy(() => import("./features/rh/pages/RhConferencia"));
const RhCargos = lazy(() => import("./features/rh/pages/RhCargos"));
const RhModeloEditor = lazy(() => import("./features/rh/pages/RhModeloEditor"));
const RhLideres = lazy(() => import("./features/rh/pages/RhLideres"));
const Desempenho = lazy(() => import("./features/desempenho/pages/Desempenho"));
const TimeLider = lazy(() => import("./features/time/pages/TimeLider"));
const InicioLiderado = lazy(() => import("./features/painel/pages/InicioLiderado"));
const FichaLiderado = lazy(() => import("./features/painel/pages/FichaLiderado"));
const Autoavaliacao = lazy(() => import("./features/avaliacao/pages/Autoavaliacao"));
const MinhaTrilha = lazy(() => import("./features/trilha/pages/MinhaTrilha"));
const MeusCards = lazy(() => import("./features/cards/pages/MeusCards"));
const InicioLider = lazy(() => import("./features/copiloto/pages/InicioLider"));
const AvaliacoesLider = lazy(() => import("./features/avaliacoes/pages/AvaliacoesLider"));
const Album = lazy(() => import("./features/album/pages/Album"));
const ConfiguracoesLider = lazy(() => import("./features/time/pages/ConfiguracoesLider"));
const AvaliacaoComportamental = lazy(() => import("./features/avaliacao/pages/AvaliacaoComportamental"));



const CarregandoPagina = () => <CarregandoTela />;

// Páginas do líder: login obrigatório, papel LIDER e barra lateral.
const PaginaLider = ({ children }: { children: ReactNode }) => (
  <ProtectedRoute allowedRole="LIDER">
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

// Páginas do esquema novo: login obrigatório, perfil exigido e barra lateral.
const PaginaDoPerfil = ({ perfil, children }: { perfil: Perfil; children: ReactNode }) => (
  <ProtectedRoute perfil={perfil}>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

// Área do RH: sem barra lateral; a tela inicial é o centro da navegação e o
// perfil da empresa, no topo de cada tela, traz a conta e a saída.
const PaginaRh = ({ children }: { children: ReactNode }) => (
  <ProtectedRoute perfil="rh">
    <div data-perfil="rh" className="min-h-screen w-full bg-background">{children}</div>
  </ProtectedRoute>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Suspense fallback={<CarregandoPagina />}>
            <Routes>
              {/* Rotas públicas */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/set-new-password" element={<SetNewPassword />} />

              {/* Líder técnico */}
              <Route path="/dashboard-lider" element={<PaginaLider><Home /></PaginaLider>} />
              <Route path="/home" element={<PaginaLider><Home /></PaginaLider>} />
              <Route path="/team" element={<PaginaLider><Team /></PaginaLider>} />
              <Route path="/team/:memberId" element={<PaginaLider><MemberDetail /></PaginaLider>} />
              <Route path="/compare" element={<PaginaLider><Compare /></PaginaLider>} />
              <Route path="/evaluation" element={<PaginaLider><EvaluationList /></PaginaLider>} />
              <Route path="/evaluation/:memberId" element={<PaginaLider><Evaluation /></PaginaLider>} />
              <Route path="/settings" element={<PaginaLider><Settings /></PaginaLider>} />

              {/* Liderado (a página tem cabeçalho próprio, sem barra lateral) */}
              <Route
                path="/dashboard-liderado"
                element={
                  <ProtectedRoute allowedRole="LIDERADO">
                    <DashboardLiderado />
                  </ProtectedRoute>
                }
              />

              {/* RH (esquema novo) */}
              <Route path="/rh" element={<PaginaRh><RhInicio /></PaginaRh>} />
              <Route path="/rh/documentos" element={<PaginaRh><RhDocumentos /></PaginaRh>} />
              <Route path="/rh/conferencia" element={<PaginaRh><RhConferencia /></PaginaRh>} />
              <Route path="/rh/cargos" element={<PaginaRh><RhCargos /></PaginaRh>} />
              <Route path="/rh/modelos/:modeloId" element={<PaginaRh><RhModeloEditor /></PaginaRh>} />
              <Route path="/rh/lideres" element={<PaginaRh><RhLideres /></PaginaRh>} />

              {/* Líder técnico e liderado (esquema novo) */}
              <Route path="/lider" element={<PaginaDoPerfil perfil="lider"><InicioLider /></PaginaDoPerfil>} />
              <Route path="/lider/desempenho" element={<PaginaDoPerfil perfil="lider"><Desempenho /></PaginaDoPerfil>} />
              <Route path="/lider/avaliacoes" element={<PaginaDoPerfil perfil="lider"><AvaliacoesLider /></PaginaDoPerfil>} />
              <Route path="/lider/album" element={<PaginaDoPerfil perfil="lider"><Album /></PaginaDoPerfil>} />
              <Route path="/lider/configuracoes" element={<PaginaDoPerfil perfil="lider"><ConfiguracoesLider /></PaginaDoPerfil>} />
              <Route path="/lider/time" element={<PaginaDoPerfil perfil="lider"><TimeLider /></PaginaDoPerfil>} />
              <Route path="/lider/time/:pessoaId" element={<PaginaDoPerfil perfil="lider"><FichaLiderado /></PaginaDoPerfil>} />
              <Route path="/lider/avaliacoes/:pessoaId" element={<PaginaDoPerfil perfil="lider"><AvaliacaoComportamental /></PaginaDoPerfil>} />
              <Route path="/liderado" element={<PaginaDoPerfil perfil="liderado"><InicioLiderado /></PaginaDoPerfil>} />
              <Route path="/liderado/autoavaliacao" element={<PaginaDoPerfil perfil="liderado"><Autoavaliacao /></PaginaDoPerfil>} />
              <Route path="/liderado/trilha" element={<PaginaDoPerfil perfil="liderado"><MinhaTrilha /></PaginaDoPerfil>} />
              <Route path="/liderado/cards" element={<PaginaDoPerfil perfil="liderado"><MeusCards /></PaginaDoPerfil>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </TooltipProvider>
      </QueryClientProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
