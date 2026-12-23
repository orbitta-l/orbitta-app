// Sessão da conta: login, pessoa, perfis e empresa. Os dados das telas ficam
// nos hooks de cada domínio (src/features/<dominio>/hooks.ts).

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { useLocation, useNavigate } from "react-router-dom";
import { loginWithEmail, logoutUser, subscribeToAuthChanges, type LoginResult } from "@/services/authService";
import {
  carregarSessaoNova,
  concluirPrimeiroAcesso,
  rotaInicial,
  ROTA_PRIMEIRO_ACESSO,
  ROTA_SEM_CADASTRO,
  type Perfil,
  type SessaoNova,
} from "@/features/auth/sessao";

interface AuthContextType {
  session: Session | null;
  /** Pessoa, perfis e empresa. Pessoa null: conta sem cadastro (ou ainda carregando). */
  pessoa: SessaoNova["pessoa"] | null;
  perfis: Perfil[];
  empresa: SessaoNova["empresa"] | null;
  /** Tela de entrada da pessoa logada; null sem login ou enquanto carrega. */
  destinoInicial: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  /** O cadastro não pôde ser lido (rede ou banco); não quer dizer que ele não exista. */
  erroSessao: boolean;
  recarregarSessao: () => void;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  /** Marca a troca da senha temporária como feita. */
  updateFirstLoginStatus: () => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  // A sessão já foi lida do navegador (evento INITIAL_SESSION do Supabase).
  const [sessionReady, setSessionReady] = useState(false);
  const [sessaoNova, setSessaoNova] = useState<SessaoNova | null>(null);
  const [erroSessao, setErroSessao] = useState(false);
  // De qual usuário é o cadastro carregado; evita mostrar a tela antes de ele chegar.
  const [donoDaSessao, setDonoDaSessao] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const isRecoveryFlow =
    location.pathname === ROTA_PRIMEIRO_ACESSO &&
    (location.hash.includes("type=recovery") || location.search.includes("type=recovery"));

  // 1. Sessão.
  // O callback do onAuthStateChange não pode esperar (await) outras chamadas
  // ao Supabase: a biblioteca segura uma trava enquanto ele roda, e uma
  // chamada esperada ali deixa o login e a renovação da sessão parados.
  // Por isso ele só guarda a sessão; o cadastro é buscado no efeito seguinte.
  // O primeiro evento (INITIAL_SESSION) traz a sessão salva no navegador.
  useEffect(() => {
    const { data: authListener } = subscribeToAuthChanges((_event, novaSessao) => {
      setSession(novaSessao);
      setSessionReady(true);
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  // 2. Cadastro: uma busca por usuário logado, não a cada renovação de token.
  useEffect(() => {
    setSessaoNova(null);
    setErroSessao(false);
    setDonoDaSessao(null);
    if (!userId) return;

    let ativo = true;
    carregarSessaoNova()
      .then((sessao) => {
        if (ativo) setSessaoNova(sessao);
      })
      .catch((erro) => {
        console.error(`Sessão: ${erro instanceof Error ? erro.message : String(erro)}`);
        if (ativo) setErroSessao(true);
      })
      .finally(() => {
        if (ativo) setDonoDaSessao(userId);
      });

    return () => {
      ativo = false;
    };
  }, [userId, tentativa]);

  const recarregarSessao = useCallback(() => setTentativa((t) => t + 1), []);

  // Carregando até a sessão ser lida e, se houver login, até o cadastro chegar.
  const loading = !sessionReady || (userId !== null && donoDaSessao !== userId);

  const destinoInicial = useMemo(
    () => (loading || !userId ? null : rotaInicial(sessaoNova)),
    [loading, userId, sessaoNova],
  );

  // 3. Redireciona quando o cadastro chega (login ou site aberto já logado).
  // Rotas protegidas sem login são tratadas pelo ProtectedRoute.
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;

  useEffect(() => {
    if (!destinoInicial) return;
    const atual = pathnameRef.current;

    if (destinoInicial === ROTA_PRIMEIRO_ACESSO) {
      if (atual !== ROTA_PRIMEIRO_ACESSO) navigate(ROTA_PRIMEIRO_ACESSO, { replace: true });
      return;
    }
    // Sem cadastro, a troca de senha continua aberta: a pessoa pode ter vindo
    // do link de recuperação.
    const saiDaTrocaDeSenha =
      atual === ROTA_PRIMEIRO_ACESSO && !isRecoveryFlow && destinoInicial !== ROTA_SEM_CADASTRO;
    if (atual === "/login" || atual === "/" || saiDaTrocaDeSenha) {
      navigate(destinoInicial, { replace: true });
    }
  }, [destinoInicial, isRecoveryFlow, navigate]);

  const updateFirstLoginStatus = useCallback(async () => {
    try {
      await concluirPrimeiroAcesso();
      setSessaoNova((s) => s && { ...s, pessoa: { ...s.pessoa, primeiro_acesso: false } });
      return { success: true };
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : String(erro);
      console.error(`Primeiro acesso: ${mensagem}`);
      return { success: false, error: mensagem };
    }
  }, []);

  const value: AuthContextType = {
    session,
    pessoa: sessaoNova?.pessoa ?? null,
    perfis: sessaoNova?.perfis ?? [],
    empresa: sessaoNova?.empresa ?? null,
    destinoInicial,
    isAuthenticated: !!session,
    loading,
    erroSessao,
    recarregarSessao,
    login: loginWithEmail,
    logout: logoutUser,
    updateFirstLoginStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return context;
}
