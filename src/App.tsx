import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, ReactNode } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { CarregandoTela } from "./shared/ui/CarregandoOrbita";
import { DashboardLayout } from "./components/DashboardLayout";
import type { Perfil } from "./features/auth/sessao";
import { queryClient } from "./shared/lib/queryClient";
import { ProvedorDeTema } from "./shared/ui/ProvedorDeTema";

// Cada página vira um arquivo separado, baixado só quando é aberta.
const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const SetNewPassword = lazy(() => import("./pages/SetNewPassword"));
const NotFound = lazy(() => import("./pages/NotFound"));
const SemCadastro = lazy(() => import("./features/auth/pages/SemCadastro"));

// Áreas do RH, do líder e do liderado (docs/plano-implementacao.md).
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
const InicioLider = lazy(() => import("./features/painel/pages/InicioLider"));
const AvaliacoesLider = lazy(() => import("./features/avaliacoes/pages/AvaliacoesLider"));
const Album = lazy(() => import("./features/album/pages/Album"));
const ConfiguracoesLider = lazy(() => import("./features/time/pages/ConfiguracoesLider"));
const AvaliacaoComportamental = lazy(() => import("./features/avaliacao/pages/AvaliacaoComportamental"));

const CarregandoPagina = () => <CarregandoTela />;

// Endereços da versão 1.0 (branch release-1.0), que ainda podem estar salvos no
// navegador: levam à área da pessoa ou, sem login, à página inicial.
const ROTAS_DA_VERSAO_1 = ["/dashboard-lider", "/dashboard-liderado", "/home", "/team/*", "/compare", "/evaluation/*", "/settings"];

const IrParaMinhaArea = () => {
  const { destinoInicial } = useAuth();
  return <Navigate to={destinoInicial ?? "/"} replace />;
};

// Páginas logadas: login obrigatório, perfil exigido e barra lateral.
const PaginaDoPerfil = ({ perfil, children }: { perfil: Perfil; children: ReactNode }) => (
  <ProtectedRoute perfil={perfil}>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);


const App = () => (
  <ProvedorDeTema>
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

              <Route path="/sem-cadastro" element={<SemCadastro />} />
              {ROTAS_DA_VERSAO_1.map((rota) => (
                <Route key={rota} path={rota} element={<IrParaMinhaArea />} />
              ))}

              {/* RH */}
              <Route path="/rh" element={<PaginaDoPerfil perfil="rh"><RhInicio /></PaginaDoPerfil>} />
              <Route path="/rh/documentos" element={<PaginaDoPerfil perfil="rh"><RhDocumentos /></PaginaDoPerfil>} />
              <Route path="/rh/conferencia" element={<PaginaDoPerfil perfil="rh"><RhConferencia /></PaginaDoPerfil>} />
              <Route path="/rh/cargos" element={<PaginaDoPerfil perfil="rh"><RhCargos /></PaginaDoPerfil>} />
              <Route path="/rh/modelos/:modeloId" element={<PaginaDoPerfil perfil="rh"><RhModeloEditor /></PaginaDoPerfil>} />
              <Route path="/rh/lideres" element={<PaginaDoPerfil perfil="rh"><RhLideres /></PaginaDoPerfil>} />

              {/* Líder técnico e liderado */}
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
  </ProvedorDeTema>
);

export default App;
