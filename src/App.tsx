import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { DashboardLayout } from "./components/DashboardLayout";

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

const queryClient = new QueryClient();

const CarregandoPagina = () => (
  <div className="flex h-screen w-full items-center justify-center bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" strokeWidth={1.5} aria-label="Carregando" />
  </div>
);

// Páginas do líder: login obrigatório, papel LIDER e barra lateral.
const PaginaLider = ({ children }: { children: ReactNode }) => (
  <ProtectedRoute allowedRole="LIDER">
    <DashboardLayout>{children}</DashboardLayout>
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

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </TooltipProvider>
      </QueryClientProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
