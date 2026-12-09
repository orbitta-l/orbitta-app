import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types/mer';
import type { Perfil } from '@/features/auth/sessao';
import { CarregandoTela } from '@/shared/ui/CarregandoOrbita';

type ProtectedRouteProps =
  // Telas do esquema novo: exigem um perfil (rh, lider, liderado, diretoria).
  | { children: ReactNode; perfil: Perfil; allowedRole?: never }
  // Telas antigas: exigem o papel da tabela usuario.
  | { children: ReactNode; allowedRole: UserRole; perfil?: never };

export function ProtectedRoute({ children, allowedRole, perfil }: ProtectedRouteProps) {
  const { isAuthenticated, profile, pessoa, perfis, destinoInicial, loading } = useAuth();

  if (loading) {
    return <CarregandoTela />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const outraTela = <Navigate to={destinoInicial ?? '/'} replace />;

  if (perfil) {
    if (!pessoa || pessoa.primeiro_acesso || !perfis.includes(perfil)) return outraTela;
    return <>{children}</>;
  }

  if (!profile || profile.role !== allowedRole) return outraTela;
  return <>{children}</>;
}
