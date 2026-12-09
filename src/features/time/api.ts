// Acesso a dados do líder: time, conexão com o Jira e liderados
// (docs/plano-implementacao.md, seções 4 e 5).

import { db, garantir, garantirOpcional } from "@/shared/lib/supabase";
import { invocarFuncao } from "@/shared/lib/invokeFunction";
import { type CompetenciaCalculada, competenciasDaPessoa, type InfoCompetencia, type Nivel } from "@/features/painel/painel";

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
  /** Caminho da foto de perfil no bucket fotos-perfil, ou null. */
  foto_path: string | null;
}

export async function listarLiderados(timeId: string): Promise<Liderado[]> {
  const linhas = garantir(
    await db
      .from("membros_time")
      .select("pessoas(id, nome, email, vinculo, usuario_jira, primeiro_acesso, foto_path, cargos(nome))")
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
      foto_path: p.foto_path ?? null,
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

// ---------------------------------------------------------------- Tarefas e ciclos do time (ADR 0015)

export interface CardDoQuadro {
  id: string;
  chave_externa: string;
  url: string;
  titulo: string | null;
  status: string;
  responsavel_id: string | null;
}

export interface CicloAtual {
  pessoa_id: string;
  ciclo: string;
  status: string;
  abre_em: string;
  prazo_em: string;
  proxima_em: string | null;
}

/** Cards do time, registros (só tecnologias) e o ciclo mais recente de cada liderado. */
export async function carregarQuadroDoTime(timeId: string) {
  const [cards, registros, ciclos, sinc] = await Promise.all([
    db.from("cards").select("id, chave_externa, url, titulo, status, responsavel_id").eq("time_id", timeId),
    db.from("registros_card").select("card_id, pessoa_id, tecnologias").eq("time_id", timeId),
    db.from("ciclos_avaliacao").select("pessoa_id, ciclo, status, abre_em, prazo_em, proxima_em").eq("time_id", timeId).order("abre_em", { ascending: false }),
    db.from("sincronizacoes").select("inicio, cards_lidos, status").eq("time_id", timeId).order("inicio", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const atual = new Map<string, CicloAtual>();
  // Antes da migração dos ciclos a tabela não existe: o selo fica "em dia".
  for (const c of (ciclos.error ? [] : ciclos.data ?? []) as CicloAtual[]) if (!atual.has(c.pessoa_id)) atual.set(c.pessoa_id, c);
  return {
    cards: garantir(cards, "Não foi possível carregar os cards do time") as CardDoQuadro[],
    registros: garantir(registros, "Não foi possível carregar os registros") as { card_id: string; pessoa_id: string; tecnologias: string[] }[],
    ciclos: atual,
    ultimaSincronizacao: garantirOpcional(sinc, "Não foi possível carregar a sincronização") as { inicio: string; cards_lidos: number; status: string } | null,
  };
}

// ---------------------------------------------------------------- Comparação de perfis (RF23)

interface LinhaCompetencia {
  id: string;
  nome: string;
  tipo: "tecnica" | "comportamental";
  especializacoes: { nome: string; categorias: { nome: string } | null } | null;
}

/** Competências de cada pessoa escolhida (comprovado e declarado), pelo RLS do líder. */
export async function carregarComparacao(pessoas: { id: string; nome: string }[]) {
  const ids = pessoas.map((p) => p.id);
  const [maturidades, evidencias] = await Promise.all([
    db.from("maturidade_calculos").select("pessoa_id, por_competencia, calculado_em").in("pessoa_id", ids).order("calculado_em", { ascending: false }),
    db.from("evidencias").select("id, pessoa_id, competencia_id, tipo, forca, nivel").in("pessoa_id", ids).not("competencia_id", "is", null),
  ]);
  const ultima = new Map<string, CompetenciaCalculada[]>();
  for (const m of garantir(maturidades, "Não foi possível carregar a maturidade") as unknown as { pessoa_id: string; por_competencia: CompetenciaCalculada[] }[]) {
    if (!ultima.has(m.pessoa_id)) ultima.set(m.pessoa_id, m.por_competencia ?? []);
  }
  const listaEvidencias = garantir(evidencias, "Não foi possível carregar as evidências") as {
    id: string; pessoa_id: string; competencia_id: string | null; tipo: string; forca: number; nivel: Nivel | null;
  }[];
  const idsCompetencias = [...new Set([...[...ultima.values()].flat().map((c) => c.competenciaId), ...listaEvidencias.flatMap((e) => (e.competencia_id ? [e.competencia_id] : []))])];
  const info = new Map<string, InfoCompetencia>();
  if (idsCompetencias.length) {
    const linhas = garantir(
      await db.from("competencias").select("id, nome, tipo, especializacoes(nome, categorias(nome))").in("id", idsCompetencias),
      "Não foi possível carregar as competências",
    ) as unknown as LinhaCompetencia[];
    for (const c of linhas) info.set(c.id, { nome: c.nome, tipo: c.tipo, categoria: c.especializacoes?.categorias?.nome ?? null, especializacao: c.especializacoes?.nome ?? null });
  }
  return pessoas.map((p) => ({
    id: p.id,
    nome: p.nome,
    competencias: competenciasDaPessoa(ultima.get(p.id) ?? [], listaEvidencias.filter((e) => e.pessoa_id === p.id), info),
  }));
}

/** Cards de um liderado (aba Tarefas da ficha), com a marca de registro. */
export async function carregarTarefasDaPessoa(pessoaId: string) {
  const linhas = garantir(
    await db
      .from("cards")
      .select("id, chave_externa, url, titulo, status, concluido_em, registros_card(pessoa_id, tecnologias)")
      .eq("responsavel_id", pessoaId)
      .order("atualizado_na_origem", { ascending: false, nullsFirst: false }),
    "Não foi possível carregar as tarefas",
  ) as unknown as {
    id: string; chave_externa: string; url: string; titulo: string | null; status: string; concluido_em: string | null;
    registros_card: { pessoa_id: string; tecnologias: string[] }[];
  }[];
  return linhas.map((c) => {
    const r = c.registros_card.find((x) => x.pessoa_id === pessoaId);
    return { id: c.id, chave: c.chave_externa, url: c.url, titulo: c.titulo ?? c.chave_externa, status: c.status, registrado: !!r, tecnologias: r?.tecnologias ?? [] };
  });
}

/** Nome do time e chave do projeto no Jira (o líder edita o próprio time, pelo RLS). */
export async function atualizarTime(timeId: string, dados: { nome: string; projeto_externo: string | null }) {
  garantir(await db.from("times").update(dados).eq("id", timeId).select("id"), "Não foi possível salvar o time");
}
