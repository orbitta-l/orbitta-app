// Peças comuns dos fluxos de primeira avaliação e de sincronização: o modelo
// de cargo aprovado de uma pessoa e o recálculo da maturidade (RF12).

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ErroHttp, erroDoBanco } from "./erros.ts";
import { calcularMaturidade, type EvidenciaEntrada, type Nivel, type TipoEvidencia } from "./dominio/maturidade.ts";

export interface CompetenciaDoModelo {
  id: string;
  nome: string;
  tipo: "tecnica" | "comportamental";
  peso: number;
  especializacao: string | null;
  categoria: string | null;
  rubrica: Partial<Record<Nivel, string>>;
}

export interface ModeloDaPessoa {
  modeloId: string;
  cargo: string;
  competencias: CompetenciaDoModelo[];
}

interface LinhaModelo {
  id: string;
  cargos: { nome: string } | null;
  modelo_competencias: {
    peso: number;
    ordem: number;
    competencia_id: string;
    competencias: {
      nome: string;
      tipo: "tecnica" | "comportamental";
      especializacoes: { nome: string; categorias: { nome: string } | null } | null;
    } | null;
    rubricas: { nivel: Nivel; acao_observavel: string }[];
  }[];
}

/**
 * Modelo aprovado da pessoa: o do degrau (cargo) com o perfil técnico dela
 * (ADR 0009). Sem perfil, ou sem modelo para o perfil, usa o modelo só do
 * degrau. Null se o cargo ainda não tem modelo aprovado.
 */
export async function modeloDaPessoa(admin: SupabaseClient, pessoaId: string): Promise<ModeloDaPessoa | null> {
  const { data: pessoa, error: erroPessoa } = await admin.from("pessoas").select("cargo_id, categoria_id").eq("id", pessoaId).maybeSingle();
  erroDoBanco(erroPessoa, "Não foi possível carregar o cadastro");
  if (!pessoa?.cargo_id) return null;

  const { data, error } = await admin
    .from("modelos_cargo")
    .select(
      "id, categoria_id, cargos(nome), modelo_competencias(peso, ordem, competencia_id, competencias(nome, tipo, especializacoes(nome, categorias(nome))), rubricas(nivel, acao_observavel))",
    )
    .eq("cargo_id", pessoa.cargo_id)
    .eq("status", "aprovado");
  erroDoBanco(error, "Não foi possível carregar o modelo de cargo");
  const modelos = (data ?? []) as unknown as (LinhaModelo & { categoria_id: string | null })[];
  const linha = modelos.find((m) => pessoa.categoria_id && m.categoria_id === pessoa.categoria_id) ??
    modelos.find((m) => m.categoria_id === null) ??
    modelos[0];
  if (!linha) return null;

  const competencias = [...linha.modelo_competencias]
    .sort((a, b) => a.ordem - b.ordem)
    .filter((mc) => mc.competencias)
    .map((mc) => ({
      id: mc.competencia_id,
      nome: mc.competencias!.nome,
      tipo: mc.competencias!.tipo,
      peso: mc.peso,
      especializacao: mc.competencias!.especializacoes?.nome ?? null,
      categoria: mc.competencias!.especializacoes?.categorias?.nome ?? null,
      rubrica: Object.fromEntries(mc.rubricas.map((r) => [r.nivel, r.acao_observavel])),
    }));
  return { modeloId: linha.id, cargo: linha.cargos?.nome ?? "", competencias };
}

export async function exigirModelo(admin: SupabaseClient, pessoaId: string): Promise<ModeloDaPessoa> {
  const modelo = await modeloDaPessoa(admin, pessoaId);
  if (!modelo) throw new ErroHttp(409, "O cargo desta pessoa ainda não tem modelo aprovado pelo RH.");
  return modelo;
}

/** Primeira avaliação concluída = autoavaliação e avaliação comportamental do ciclo inicial concluídas. */
export async function primeiraAvaliacaoConcluida(admin: SupabaseClient, pessoaId: string): Promise<boolean> {
  const [auto, comp] = await Promise.all([
    admin.from("autoavaliacoes").select("status").eq("pessoa_id", pessoaId).eq("ciclo", "inicial").maybeSingle(),
    admin.from("avaliacoes_comportamentais").select("status").eq("pessoa_id", pessoaId).eq("ciclo", "inicial").maybeSingle(),
  ]);
  return auto.data?.status === "concluida" && comp.data?.status === "concluida";
}

/**
 * Recalcula e grava a maturidade da pessoa, se a primeira avaliação dela já
 * foi concluída (antes disso o painel mostra "aguardando primeira avaliação").
 */
export async function recalcularMaturidade(admin: SupabaseClient, pessoaId: string, empresaId: string): Promise<boolean> {
  if (!(await primeiraAvaliacaoConcluida(admin, pessoaId))) return false;
  const modelo = await modeloDaPessoa(admin, pessoaId);
  if (!modelo) return false;

  const { data: evidencias, error } = await admin
    .from("evidencias")
    .select("id, competencia_id, tipo, nivel")
    .eq("pessoa_id", pessoaId)
    .not("competencia_id", "is", null);
  erroDoBanco(error, "Não foi possível carregar as evidências");

  const entrada: EvidenciaEntrada[] = (evidencias ?? []).map((e) => ({
    id: e.id,
    competenciaId: e.competencia_id,
    tipo: e.tipo as TipoEvidencia,
    nivel: e.nivel as Nivel | null,
  }));
  const r = calcularMaturidade(modelo.competencias, entrada);

  const { error: erroGravar } = await admin.from("maturidade_calculos").insert({
    empresa_id: empresaId,
    pessoa_id: pessoaId,
    modelo_cargo_id: modelo.modeloId,
    nivel: r.nivel,
    nivel_tecnico: r.nivelTecnico,
    nivel_comportamental: r.nivelComportamental,
    prontidao_pct: r.prontidaoPct,
    por_competencia: r.porCompetencia,
  });
  erroDoBanco(erroGravar, "Não foi possível gravar a maturidade");
  return true;
}

/** Lança 403 se a pessoa logada não for líder do time da pessoa. */
export async function exigirLiderDe(admin: SupabaseClient, liderId: string, pessoaId: string): Promise<{ timeId: string }> {
  const { data } = await admin
    .from("membros_time")
    .select("time_id, times!inner(lider_id)")
    .eq("pessoa_id", pessoaId)
    .eq("times.lider_id", liderId)
    .limit(1)
    .maybeSingle();
  if (!data) throw new ErroHttp(403, "Esta pessoa não faz parte do seu time.");
  return { timeId: data.time_id };
}
