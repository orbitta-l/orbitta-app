// Saída da conta, comum à barra lateral e ao perfil da empresa no RH.

import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { queryClient } from "@/shared/lib/queryClient";
import type { Perfil } from "./sessao";

export const NOME_DO_PERFIL: Record<Perfil, string> = {
  rh: "RH",
  lider: "Líder técnico",
  liderado: "Liderado",
  diretoria: "Diretoria",
};

export function iniciais(nome: string): string {
  if (!nome) return "U";
  return nome
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Encerra a sessão e volta à página inicial, sempre: mesmo que o servidor não
 * responda, a sessão do navegador é apagada (logoutUser) e a navegação
 * acontece. Limpa o cache para nada da conta anterior ficar na memória e
 * substitui o histórico, para "voltar" não reabrir a área logada.
 */
export function useSair(antes?: () => void) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  return async () => {
    antes?.();
    try {
      await logout();
    } catch (erro) {
      console.error(`Saída: ${erro instanceof Error ? erro.message : String(erro)}`);
    } finally {
      queryClient.clear();
      navigate("/", { replace: true });
      toast({ title: "Você saiu da conta", description: "Até a próxima." });
    }
  };
}
