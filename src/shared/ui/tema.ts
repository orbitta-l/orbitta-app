// Tema visual por perfil (src/index.css): a área da rota decide a cor da barra
// lateral e da faixa do cabeçalho. Quem tem mais de um perfil vê a cor da área
// em que está.

import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export type TemaDoPerfil = "lider" | "liderado" | "rh";

export function temaDaRota(caminho: string, perfis: readonly string[]): TemaDoPerfil {
  if (caminho.startsWith("/liderado")) return "liderado";
  if (caminho.startsWith("/rh")) return "rh";
  if (caminho.startsWith("/lider")) return "lider";
  if (perfis.includes("liderado") && !perfis.includes("lider")) return "liderado";
  if (perfis.includes("rh") && !perfis.includes("lider")) return "rh";
  return "lider";
}

export function useTemaDoPerfil(): TemaDoPerfil {
  const { pathname } = useLocation();
  const { perfis } = useAuth();
  return temaDaRota(pathname, perfis);
}
