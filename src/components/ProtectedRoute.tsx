import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types/mer';
import type { Perfil } from '@/features/auth/sessao';
import { Loader2 } from 'lucide-react';

type ProtectedRouteProps =
  // Telas do esquema novo: exigem um perfil (rh, lider, liderado, diretoria).
  | { children: ReactNode; perfil: Perfil; allowedRole?: never }
  // Telas antigas: exigem o papel da tabela usuario.
  | { children: ReactNode; allowedRole: UserRole; perfil?: never };

export function ProtectedRoute({ children, allowedRole, perfil }: ProtectedRouteProps) {
  const { isAuthenticated, profile, pessoa, perfis, destinoInicial, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" strokeWidth={1.5} aria-label="Carregando" />
      </div>
    );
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
