// RI10 (RF07, RF08): autoavaliação técnica do liderado.
// O liderado escolhe uma categoria e uma especialização do catálogo técnico da
// empresa e, para cada competência, marca a frase da régua (M1 a M4) que
// descreve o que faz hoje, ou "não conheço". As competências técnicas do cargo
// são obrigatórias; as de outras áreas, opcionais. Comportamento fica só com o
// líder (avaliação comportamental).
// "carregar": catálogo agrupado, obrigatórias, respostas e "quero aprender".
// "enviar": grava as declarações (dá para refazer depois); cada nível declarado
// vira evidência fraca, que nunca sobe nível sozinha; "quero aprender" vira
// interesse. Sem IA.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { servir } from "../_shared/handler.ts";
import { erroDoBanco, exigir } from "../_shared/erros.ts";
import { exigirModelo, recalcularMaturidade } from "../_shared/carreira.ts";
import { reguaDe, validarDeclaracoes } from "../_shared/dominio/autoavaliacao.ts";
import { FORCA, type Nivel } from "../_shared/dominio/maturidade.ts";
import { cicloAtual } from "../_shared/ciclos.ts";

const MAX_QUERO_APRENDER = 10;

interface CompetenciaDoCatalogo {
  id: string;
  nome: string;
  descricao: string | null;
  rubrica: Partial<Record<Nivel, string>> | null;
  especializacao: { id: string; nome: string; descricao: string | null } | null;
  categoria: { id: string; nome: string; descricao: string | null } | null;
}

async function catalogoTecnico(admin: SupabaseClient, empresaId: string): Promise<CompetenciaDoCatalogo[]> {
  const { data, error } = await admin
    .from("competencias")
    .select("id, nome, descricao, rubrica, especializacoes(id, nome, descricao, categorias(id, nome, descricao))")
    .eq("empresa_id", empresaId)
    .eq("tipo", "tecnica")
    .order("nome");
  erroDoBanco(error, "Não foi possível carregar o catálogo de competências");
  return (data ?? []).map((c) => {
    const esp = c.especializacoes as unknown as
      | { id: string; nome: string; descricao: string | null; categorias: { id: string; nome: string; descricao: string | null } | null }
      | null;
    return {
      id: c.id,
      nome: c.nome,
      descricao: c.descricao,
      rubrica: c.rubrica as CompetenciaDoCatalogo["rubrica"],
      especializacao: esp ? { id: esp.id, nome: esp.nome, descricao: esp.descricao } : null,
      categoria: esp?.categorias ?? null,
    };
  });
}

/** Catálogo em categorias, cada uma com suas especializações e competências, em ordem alfabética. */
function agrupar(catalogo: CompetenciaDoCatalogo[], reguaPorId: Map<string, Record<Nivel, string>>) {
  const categorias = new Map<string, {
    id: string;
    nome: string;
    descricao: string | null;
    especializacoes: Map<string, { id: string; nome: string; descricao: string | null; competencias: unknown[] }>;
  }>();
  for (const c of catalogo) {
    const cat = c.categoria ?? { id: "outras", nome: "Outras", descricao: null };
    const esp = c.especializacao ?? { id: `${cat.id}-geral`, nome: "Geral", descricao: null };
    if (!categorias.has(cat.id)) categorias.set(cat.id, { ...cat, especializacoes: new Map() });
    const grupo = categorias.get(cat.id)!.especializacoes;
    if (!grupo.has(esp.id)) grupo.set(esp.id, { ...esp, competencias: [] });
    grupo.get(esp.id)!.competencias.push({ id: c.id, nome: c.nome, descricao: c.descricao, regua: reguaPorId.get(c.id) });
  }
  const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
  return [...categorias.values()].sort(porNome).map((cat) => ({
    id: cat.id,
    nome: cat.nome,
    descricao: cat.descricao,
    especializacoes: [...cat.especializacoes.values()].sort(porNome),
  }));
}

servir("autoavaliacao", { perfis: ["liderado"] }, async ({ corpo, pessoa, admin }) => {
  const acao = corpo.acao === "enviar" ? "enviar" : "carregar";
  const modelo = await exigirModelo(admin, pessoa.id);
  const catalogo = await catalogoTecnico(admin, pessoa.empresa_id);
  const doCatalogo = new Map(catalogo.map((c) => [c.id, c]));
  const doCargo = modelo.competencias.filter((c) => c.tipo === "tecnica");

  // Ciclo trimestral em andamento (ADR 0015); sem ciclo aberto, o "inicial".
  const ciclo = await cicloAtual(admin, pessoa.id);
  const { data: atual } = await admin
    .from("autoavaliacoes")
    .select("id, status, concluida_em, respostas")
    .eq("pessoa_id", pessoa.id)
    .eq("ciclo", ciclo)
    .maybeSingle();

  if (acao === "carregar") {
    // A régua do cargo (aprovada pelo RH) vale primeiro; depois a do catálogo.
    const reguaPorId = new Map(catalogo.map((c) => [c.id, reguaDe(c.rubrica)]));
    for (const c of doCargo) reguaPorId.set(c.id, reguaDe(c.rubrica, doCatalogo.get(c.id)?.rubrica));

    const { data: interesses } = await admin
      .from("interesses")
      .select("competencia_id")
      .eq("pessoa_id", pessoa.id)
      .not("competencia_id", "is", null);

    // Respostas do formato antigo (perguntas em situações) não têm competencia_id e ficam de fora.
    const respostas = (Array.isArray(atual?.respostas) ? atual.respostas : []).filter(
      (r): r is { competencia_id: string; nivel: Nivel | null } =>
        typeof (r as { competencia_id?: unknown })?.competencia_id === "string" && doCatalogo.has((r as { competencia_id: string }).competencia_id),
    );

    return {
      status: respostas.length && atual?.status === "concluida" ? "concluida" : "pendente",
      concluida_em: atual?.concluida_em ?? null,
      cargo: modelo.cargo,
      do_cargo: doCargo.map((c) => ({
        id: c.id,
        nome: c.nome,
        descricao: doCatalogo.get(c.id)?.descricao ?? null,
        especializacao: c.especializacao,
        categoria: c.categoria,
        regua: reguaPorId.get(c.id),
      })),
      categorias: agrupar(catalogo, reguaPorId),
      respostas,
      quero_aprender: (interesses ?? []).map((i) => i.competencia_id as string),
    };
  }

  // Competência técnica do cargo que não está no catálogo da empresa também vale.
  const validas = new Set([...doCatalogo.keys(), ...doCargo.map((c) => c.id)]);
  const { declaracoes, faltam } = validarDeclaracoes(corpo.respostas, validas, doCargo.map((c) => c.id));
  exigir(faltam.length === 0, "Responda todas as competências do seu cargo antes de enviar.");

  const queroAprender = [
    ...new Set((Array.isArray(corpo.quero_aprender) ? corpo.quero_aprender : []).filter((v): v is string => typeof v === "string" && validas.has(v))),
  ].slice(0, MAX_QUERO_APRENDER);

  const { data: registro, error: erroAuto } = await admin
    .from("autoavaliacoes")
    .upsert(
      {
        empresa_id: pessoa.empresa_id,
        pessoa_id: pessoa.id,
        modelo_cargo_id: modelo.modeloId,
        ciclo,
        respostas: declaracoes.map((d) => ({ competencia_id: d.competenciaId, nivel: d.nivel })),
        status: "concluida",
        // A data da primeira conclusão fica: é ela que marca a primeira avaliação.
        concluida_em: atual?.status === "concluida" && atual.concluida_em ? atual.concluida_em : new Date().toISOString(),
      },
      { onConflict: "pessoa_id,ciclo" },
    )
    .select("id")
    .single();
  erroDoBanco(erroAuto, "Não foi possível gravar a autoavaliação");

  // Interesses por competência são refeitos; temas livres de outras telas ficam.
  const { error: erroApagar } = await admin.from("interesses").delete().eq("pessoa_id", pessoa.id).not("competencia_id", "is", null);
  erroDoBanco(erroApagar, "Não foi possível atualizar os interesses");
  if (queroAprender.length) {
    const { error } = await admin
      .from("interesses")
      .insert(queroAprender.map((id) => ({ empresa_id: pessoa.empresa_id, pessoa_id: pessoa.id, competencia_id: id })));
    erroDoBanco(error, "Não foi possível gravar os interesses");
  }

  // Evidências da autoavaliação anterior (inclusive as do formato antigo) dão lugar às novas.
  const { error: erroEvid } = await admin.from("evidencias").delete().eq("origem_tipo", "autoavaliacao").eq("origem_id", registro!.id);
  erroDoBanco(erroEvid, "Não foi possível atualizar as evidências da autoavaliação");
  const nomes = new Map([...catalogo.map((c) => [c.id, c.nome] as const), ...doCargo.map((c) => [c.id, c.nome] as const)]);
  const declaradas = declaracoes.filter((d) => d.nivel);
  if (declaradas.length) {
    const { error } = await admin.from("evidencias").insert(
      declaradas.map((d) => ({
        empresa_id: pessoa.empresa_id,
        pessoa_id: pessoa.id,
        competencia_id: d.competenciaId,
        tipo: "autoavaliacao",
        forca: FORCA.autoavaliacao,
        nivel: d.nivel,
        origem_tipo: "autoavaliacao",
        origem_id: registro!.id,
        descricao: `Autoavaliação: ${nomes.get(d.competenciaId) ?? "competência"}`,
      })),
    );
    erroDoBanco(error, "Não foi possível gravar as evidências da autoavaliação");
  }

  await recalcularMaturidade(admin, pessoa.id, pessoa.empresa_id);
  return { ok: true, declaradas: declaradas.length, quero_aprender: queroAprender.length };
});
