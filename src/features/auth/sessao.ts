// Sessão do esquema novo (pessoas e perfis) e a rota inicial de cada pessoa.
// Convive com o perfil antigo (tabela usuario) até a virada.

import { supabase } from "@/lib/supabaseClient";
import type { Usuario } from "@/types/mer";

export type Perfil = "liderado" | "lider" | "rh" | "diretoria";

export interface SessaoNova {
  pessoa: {
    id: string;
    nome: string;
    email: string;
    vinculo: "estagiario" | "efetivo" | null;
    cargo_id: string | null;
    primeiro_acesso: boolean;
    /** Caminho da foto de perfil (bucket fotos-perfil), ou null. */
    foto_path?: string | null;
  };
  perfis: Perfil[];
  empresa: { id: string; nome: string };
}

export const ROTA_PRIMEIRO_ACESSO = "/set-new-password";

/** Tela de entrada de cada perfil do esquema novo, em ordem de prioridade. */
export const ROTA_POR_PERFIL: [Perfil, string][] = [
  ["rh", "/rh"],
  ["lider", "/lider"],
  ["liderado", "/liderado"],
];

/**
 * Para onde a pessoa vai depois do login. O esquema novo tem prioridade; quem
 * só existe no esquema antigo continua indo para as telas antigas.
 */
export function rotaInicial(sessao: SessaoNova | null, perfilAntigo: Usuario | null): string | null {
  if (sessao) {
    if (sessao.pessoa.primeiro_acesso) return ROTA_PRIMEIRO_ACESSO;
    return ROTA_POR_PERFIL.find(([perfil]) => sessao.perfis.includes(perfil))?.[1] ?? null;
  }
  if (perfilAntigo) {
    if (perfilAntigo.role === "LIDERADO" && perfilAntigo.first_login) return ROTA_PRIMEIRO_ACESSO;
    return perfilAntigo.role === "LIDER" ? "/dashboard-lider" : "/dashboard-liderado";
  }
  return null;
}

export async function carregarSessaoNova(): Promise<SessaoNova | null> {
  const { data, error } = await supabase.rpc("minha_sessao");
  if (error) {
    console.error("Erro ao carregar a sessão:", error.message);
    return null;
  }
  return (data as SessaoNova | null) ?? null;
}

export async function concluirPrimeiroAcesso(): Promise<void> {
  const { error } = await supabase.rpc("concluir_primeiro_acesso");
  if (error) throw new Error("Não foi possível concluir o primeiro acesso.");
}
