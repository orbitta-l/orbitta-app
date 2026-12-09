// Acesso a dados do líder: time, conexão com o Jira e liderados
// (docs/plano-implementacao.md, seções 4 e 5).

import { db, garantir, garantirOpcional } from "@/shared/lib/supabase";
import { invocarFuncao } from "@/shared/lib/invokeFunction";

export async function buscarMeuTime(liderId: string) {
  return garantirOpcional(
    await db.from("times").select("id, nome, projeto_externo").eq("lider_id", liderId).maybeSingle(),
    "Não foi possível carregar o seu time",
  );
}

export async function criarTime(dados: { empresaId: string; liderId: string; nome: string; projeto: string }) {
  return garantir(
    await db
      .from("times")
      .insert({ empresa_id: dados.empresaId, lider_id: dados.liderId, nome: dados.nome, projeto_externo: dados.projeto || null })
      .select("id, nome, projeto_externo")
      .single(),
    "Não foi possível criar o time. Talvez já exista um time com esse nome",
  );
}

export function testarJira(projeto: string) {
  return invocarFuncao<{ ok: boolean; mensagem: string }>("testar-jira", { projeto });
}

export interface Liderado {
  id: string;
  nome: string;
  email: string;
  vinculo: "estagiario" | "efetivo" | null;
  usuario_jira: string | null;
  primeiro_acesso: boolean;
  cargo: string | null;
}

export async function listarLiderados(timeId: string): Promise<Liderado[]> {
  const linhas = garantir(
    await db
      .from("membros_time")
      .select("pessoas(id, nome, email, vinculo, usuario_jira, primeiro_acesso, cargos(nome))")
      .eq("time_id", timeId)
      .eq("papel", "liderado"),
    "Não foi possível listar os liderados",
  );
  return linhas
    .map((linha) => linha.pessoas)
    .filter((p): p is NonNullable<typeof p> => !!p)
    .map((p) => ({
      id: p.id,
      nome: p.nome,
      email: p.email,
      vinculo: p.vinculo,
      usuario_jira: p.usuario_jira,
      primeiro_acesso: p.primeiro_acesso,
      cargo: (p.cargos as { nome: string } | null)?.nome ?? null,
    }))
    // Pessoas sempre em ordem alfabética, nunca do melhor para o pior (regra 24).
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export interface CargoAprovado {
  id: string;
  nome: string;
  /** Perfis técnicos com modelo aprovado neste cargo (ADR 0009). */
  perfis: { id: string; nome: string }[];
  /** Há modelo só com a base comum, para quem ainda não tem perfil técnico. */
  semPerfil: boolean;
}

/** Cargos que já podem receber liderados: só os com modelo aprovado pelo RH. */
export async function listarCargosAprovados(): Promise<CargoAprovado[]> {
  const linhas = garantir(
    await db
      .from("cargos")
      .select("id, nome, nivel_ordem, modelos_cargo!inner(status, categoria_id, categorias(id, nome))")
      .eq("modelos_cargo.status", "aprovado")
      .order("nivel_ordem"),
    "Não foi possível listar os cargos",
  );
  return linhas.map((c) => {
    const modelos = c.modelos_cargo as unknown as { categoria_id: string | null; categorias: { id: string; nome: string } | null }[];
    return {
      id: c.id,
      nome: c.nome,
      perfis: modelos
        .flatMap((m) => (m.categorias ? [m.categorias] : []))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
      semPerfil: modelos.some((m) => m.categoria_id === null),
    };
  });
}

export interface NovoLiderado {
  time_id: string;
  nome: string;
  email: string;
  vinculo: "estagiario" | "efetivo";
  cargo_id: string;
  /** Perfil técnico (categoria) do liderado; vazio = só a base comum. */
  categoria_id?: string;
  usuario_jira?: string;
}

export function criarLiderado(dados: NovoLiderado) {
  return invocarFuncao<{ pessoa_id: string; senha_temporaria: string }>("criar-liderado", { ...dados });
}

export function removerLiderado(pessoaId: string) {
  return invocarFuncao<{ ok: boolean }>("remover-liderado", { pessoa_id: pessoaId });
}
