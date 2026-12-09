// Saída da conta, comum à barra lateral e ao perfil da empresa no RH.

import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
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

/** Encerra a sessão, avisa e volta à página inicial. */
export function useSair(antes?: () => void) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  return () => {
    antes?.();
    logout();
    toast({
      title: "Saindo...",
      description: "Você foi desconectado com sucesso.",
    });
    navigate("/");
  };
}
