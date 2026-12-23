import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import type { Perfil } from "@/features/auth/sessao";
import { CarregandoTela } from "@/shared/ui/CarregandoOrbita";

/** Exige login e um perfil (rh, lider, liderado, diretoria); senão, leva à tela da pessoa. */
export function ProtectedRoute({ children, perfil }: { children: ReactNode; perfil: Perfil }) {
  const { isAuthenticated, pessoa, perfis, destinoInicial, loading } = useAuth();

  if (loading) return <CarregandoTela />;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (!pessoa || pessoa.primeiro_acesso || !perfis.includes(perfil)) {
    return <Navigate to={destinoInicial ?? "/"} replace />;
  }
  return <>{children}</>;
}
