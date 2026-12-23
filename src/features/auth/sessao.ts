// Sessão da pessoa logada (pessoas e perfis) e a rota inicial de cada uma.

import { supabase } from "@/lib/supabaseClient";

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
export const ROTA_SEM_CADASTRO = "/sem-cadastro";

/** Tela de entrada de cada perfil, em ordem de prioridade. */
export const ROTA_POR_PERFIL: [Perfil, string][] = [
  ["rh", "/rh"],
  ["lider", "/lider"],
  ["liderado", "/liderado"],
];

/** Para onde a conta logada vai depois do login. */
export function rotaInicial(sessao: SessaoNova | null): string {
  if (!sessao) return ROTA_SEM_CADASTRO;
  if (sessao.pessoa.primeiro_acesso) return ROTA_PRIMEIRO_ACESSO;
  return ROTA_POR_PERFIL.find(([perfil]) => sessao.perfis.includes(perfil))?.[1] ?? ROTA_SEM_CADASTRO;
}

/** Null: a conta não tem cadastro. Falha de rede ou do banco vira erro. */
export async function carregarSessaoNova(): Promise<SessaoNova | null> {
  const { data, error } = await supabase.rpc("minha_sessao");
  if (error) throw new Error(`Erro ao carregar a sessão: ${error.message}`);
  return (data as SessaoNova | null) ?? null;
}

export async function concluirPrimeiroAcesso(): Promise<void> {
  const { error } = await supabase.rpc("concluir_primeiro_acesso");
  if (error) throw new Error("Não foi possível concluir o primeiro acesso.");
}
