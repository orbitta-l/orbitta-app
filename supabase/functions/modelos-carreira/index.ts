// Modelos de cargo em duas camadas (ADR 0009), gerados pela IA com fontes:
// - "preparar": lista as fontes que a IA vai ler e o modelo que vai responder,
//   para a tela mostrar de onde o resultado sai antes de gerar;
// - "gerar-escada": em três etapas curtas, cada uma num pedido (uma chamada só
//   à IA passava do limite de 150 s do plano gratuito):
//     "degraus": cargos do RH com prioridade, mais os que faltam, com fonte;
//     "grade":   peso e nível esperado de cada comportamento SFIA por degrau;
//     "regua":   texto M1 a M4 de cada comportamento (em duas chamadas paralelas).
//   Cada etapa grava o que fez; se uma falhar, a tela continua de onde parou.
// - "gerar-perfil": competências técnicas de uma categoria, com peso e rubrica.
// O resultado chega como rascunho; o RH edita e aprova na plataforma.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { gerarJsonComModelo, modeloPrevisto } from "../_shared/ia.ts";
import { carregarMaterialRh, comMissaoEValores, documentosParaPrompt, type MaterialRh, referenciasParaPrompt } from "../_shared/contexto-rh.ts";
import {
  COMPORTAMENTOS_SFIA,
  ESQUEMA_DEGRAUS,
  ESQUEMA_GRADE,
  ESQUEMA_PERFIL_COMPETENCIAS,
  ESQUEMA_REGUA,
  ESQUEMA_RUBRICAS,
  REGUA_SFIA,
  validarDegraus,
  validarGrade,
  validarPerfilGerado,
  validarReguaComportamentos,
  validarRubricasPorNome,
} from "../_shared/dominio/escada.ts";
import { normalizar } from "../_shared/dominio/texto.ts";

const REGUA_TEXTO = Object.entries(REGUA_SFIA).map(([n, t]) => `${n} = ${t}`).join("; ");

const SISTEMA_DEGRAUS = `Você monta os degraus da escada de carreira técnica de uma empresa.

Prioridade:
- Os cargos que o RH já cadastrou são fixos: use exatamente os mesmos nomes, na mesma ordem. Nunca remova nem renomeie um cargo do RH.
- Acrescente só os degraus que faltam para a carreira ficar coerente (por exemplo, um degrau de entrada ou um degrau acima do topo), sempre com fonte. Se a escada do RH já estiver completa, não acrescente nada.

Fundamentação:
- Cada degrau cita fontes: um trecho literal dos documentos da empresa ("documento", referencia = id, trecho copiado), a ocupação CBO ("cbo", referencia = código) ou um código SFIA da lista ("sfia", referencia = código). Não invente fontes.
- O nível SFIA do degrau segue as responsabilidades genéricas da SFIA: 1 segue orientação, 2 auxilia, 3 aplica, 4 habilita, 5 garante e aconselha, 6 inicia e influencia, 7 define a estratégia. Nunca diminui de um degrau para o seguinte.
- O nível técnico esperado do degrau (M1 a M4) segue a régua: ${REGUA_TEXTO}.
- Descrição e justificativa curtas (uma frase cada).

Escreva em português, sem emojis.`;

const SISTEMA_GRADE = `Você recebe os degraus de uma escada de carreira técnica, com o nível SFIA de cada um, e comportamentos SFIA. Para cada comportamento pedido, dê o peso em cada degrau.

- "pesos" é uma lista com um número por degrau, na mesma ordem dos degraus.
- Peso de 1 a 4: 4 = essencial no degrau, 3 = muito importante, 2 = importante, 1 = complementar. O peso segue as responsabilidades SFIA do nível de cada degrau: por exemplo, Liderança pesa pouco no início e chega a 4 nos degraus de especialista; Aprendizagem pesa muito no início.
- Responda só o JSON, sem explicações.`;

const SISTEMA_REGUA = `Escreva a régua de quatro níveis dos comportamentos SFIA pedidos, válida para a escada de carreira inteira de uma empresa de tecnologia.

Régua: ${REGUA_TEXTO}.
Para cada nível, uma ação que um líder técnico consegue observar no dia a dia do time ou nos cards do quadro, em uma frase. Descreva o que a pessoa faz, nunca falta ou nota baixa. Use a descrição de cada comportamento na SFIA como base.

Escreva em português, sem emojis.`;

const SISTEMA_PERFIL = `Você monta o perfil técnico de uma categoria de conhecimento de uma empresa de tecnologia: as competências técnicas concretas da categoria, com peso e fonte. A rubrica vem depois, em outro pedido.

Regras:
- Use as especializações e competências da categoria no catálogo da empresa e no catálogo base; acrescente uma competência nova só se a categoria pedir e houver fonte.
- Cada competência é uma habilidade concreta, observável num card, com nome curto. Fica numa especialização da categoria.
- Entre 4 e 10 competências. Descrição e justificativa em uma frase curta.
- Fontes: trecho literal dos documentos da empresa ("documento"), ocupação CBO ("cbo") ou habilidade SFIA da lista ("sfia"). Não invente fontes.
- Peso de 1 a 4 dentro da categoria: 4 = central na categoria, 3 = muito importante, 2 = importante, 1 = complementar. Justifique em uma frase.

Escreva em português, sem emojis.`;

const SISTEMA_RUBRICAS = `Escreva a rubrica de quatro níveis de cada competência técnica pedida, na régua única da carreira: ${REGUA_TEXTO}.
Para cada nível, uma ação que um líder técnico consegue observar nos cards do quadro, em uma frase. Descreva o que a pessoa faz, nunca falta ou nota baixa. Use o nome da competência exatamente como veio.

Escreva em português, sem emojis.`;

type Cargo = { id: string; nome: string; nivel_ordem: number; criado_por: string; area_id: string | null; cbo_id: string | null };

async function cargosDaEmpresa(doUsuario: SupabaseClient): Promise<Cargo[]> {
  const { data, error } = await doUsuario.from("cargos").select("id, nome, nivel_ordem, criado_por, area_id, cbo_id").order("nivel_ordem");
  erroDoBanco(error, "Não foi possível ler os cargos");
  return (data ?? []) as Cargo[];
}

async function material(doUsuario: SupabaseClient): Promise<MaterialRh> {
  const [{ data: empresa }, base] = await Promise.all([
    doUsuario.from("empresas").select("missao, valores").single(),
    carregarMaterialRh(doUsuario),
  ]);
  return comMissaoEValores(base, empresa);
}

/** Garante a categoria e a especialização e devolve o id da especialização. */
async function especializacao(doUsuario: SupabaseClient, tipo: string, categoria: string, nome: string): Promise<string> {
  const { data, error } = await doUsuario.rpc("garantir_especializacao", { p_tipo: tipo, p_categoria: categoria, p_especializacao: nome });
  erroDoBanco(error, "Não foi possível organizar a categoria e a especialização");
  return data as string;
}

/** Cria as competências que faltam (reaproveita as que já existem pelo nome) e devolve id por nome. */
async function garantirCompetencias(
  doUsuario: SupabaseClient,
  empresaId: string,
  itens: { nome: string; tipo: "tecnica" | "comportamental"; descricao: string; especializacao_id: string }[],
): Promise<Map<string, string>> {
  const { error } = await doUsuario.from("competencias").upsert(
    itens.map((i) => ({ empresa_id: empresaId, ...i })),
    { onConflict: "empresa_id,nome", ignoreDuplicates: true },
  );
  erroDoBanco(error, "Não foi possível atualizar o catálogo de competências");
  const { data, error: erroLeitura } = await doUsuario.from("competencias").select("id, nome").in("nome", itens.map((i) => i.nome));
  erroDoBanco(erroLeitura, "Não foi possível ler o catálogo de competências");
  return new Map((data ?? []).map((c) => [c.nome as string, c.id as string]));
}

async function proximaVersao(doUsuario: SupabaseClient, tabela: "escadas" | "perfis_tecnicos", filtro: [string, string]): Promise<number> {
  const { data } = await doUsuario.from(tabela).select("versao").eq(filtro[0], filtro[1]).order("versao", { ascending: false }).limit(1).maybeSingle();
  return ((data?.versao as number | undefined) ?? 0) + 1;
}

// ---------- preparar ----------

async function preparar(doUsuario: SupabaseClient, camada: string, categoria: string | null) {
  const [m, cargos] = await Promise.all([material(doUsuario), cargosDaEmpresa(doUsuario)]);
  const cbos = m.referencias.filter((r) => r.tipo === "cbo" && cargos.some((c) => c.cbo_id === r.id));
  const comum = {
    modelo: modeloPrevisto("julgamento"),
    documentos: m.documentos.map((d) => d.titulo),
    cbo: cbos.map((r) => `${r.codigo} ${r.titulo}`),
  };
  if (camada === "perfil") {
    const { data: base } = await doUsuario.from("catalogo_base").select("especializacao, competencia").eq("categoria", categoria ?? "");
    return {
      ...comum,
      sfia: m.referencias.filter((r) => r.tipo === "sfia_habilidade").map((r) => `${r.codigo} ${r.titulo}`),
      catalogo: (base ?? []).map((b) => `${b.especializacao}: ${b.competencia}`),
    };
  }
  return {
    ...comum,
    cargos_rh: cargos.filter((c) => c.criado_por === "rh").map((c) => c.nome),
    sfia: COMPORTAMENTOS_SFIA.map((c) => `${c.codigo} ${c.nome}`),
  };
}


/**
 * Divide uma lista em grupos de até `tamanho` itens, para chamadas à IA em
 * paralelo. O Gemini gratuito responde devagar (cerca de 10 tokens por
 * segundo em 8/12/2026); respostas curtas cabem no limite de tempo.
 */
function emGrupos<T>(lista: T[], tamanho: number): T[][] {
  const grupos: T[][] = [];
  for (let i = 0; i < lista.length; i += tamanho) grupos.push(lista.slice(i, i + tamanho));
  return grupos;
}

const rubricaCompleta = (r: unknown) =>
  !!r && typeof r === "object" && ["M1", "M2", "M3", "M4"].every((n) => String((r as Record<string, unknown>)[n] ?? "").trim() !== "");

type EtapaEscada = "degraus" | "grade" | "regua";

// ---------- gerar-escada, etapa 1: degraus ----------

async function gerarDegraus(doUsuario: SupabaseClient, admin: SupabaseClient, empresaId: string) {
  // Um rascunho novo substitui o anterior; degraus sugeridos ainda não aprovados saem junto.
  await doUsuario.from("escadas").delete().eq("status", "rascunho");
  await doUsuario.from("cargos").delete().eq("criado_por", "ia");

  const [m, cargos, { data: aprovada }] = await Promise.all([
    material(doUsuario),
    cargosDaEmpresa(doUsuario),
    doUsuario.from("escadas").select("escada_comportamentos(codigo_sfia, rubrica)").eq("status", "aprovado").maybeSingle(),
  ]);
  const cargosRh = cargos.filter((c) => c.criado_por === "rh");
  const cbos = m.referencias.filter((r) => r.tipo === "cbo" && cargos.some((c) => c.cbo_id === r.id));
  const comportamentos = m.referencias.filter((r) => r.tipo === "sfia_comportamento");

  const mensagem = [
    cargosRh.length
      ? `Cargos que o RH já cadastrou (fixos, nesta ordem): ${cargosRh.map((c) => c.nome).join("; ")}.`
      : "O RH ainda não cadastrou cargos: proponha a escada inteira.",
    cbos.length ? `Ocupações CBO dos cargos:\n${referenciasParaPrompt(cbos)}` : "",
    `Referências SFIA (podem ser citadas como fonte):\n${referenciasParaPrompt(m.referencias.filter((r) => r.tipo !== "cbo"))}`,
    m.documentos.length ? `Documentos da empresa (cite pelo id):\n${documentosParaPrompt(m.documentos)}` : "A empresa não tem documentos; use a CBO e a SFIA.",
  ].filter(Boolean).join("\n\n");

  const resposta = await gerarJsonComModelo({
    admin, empresaId, funcionalidade: "gerar-escada-degraus", tarefa: "julgamento",
    sistema: SISTEMA_DEGRAUS, mensagem, esquema: ESQUEMA_DEGRAUS, raciocinio: "baixo", maxTokens: 6000,
  });
  const v = validarDegraus(resposta.dados, cargosRh, m.contexto);
  if (!v.ok) throw new ErroHttp(422, `A IA não montou degraus válidos. Tente de novo. Detalhes: ${v.erros.slice(0, 3).join("; ")}`);

  // Degraus sugeridos pela IA viram cargos marcados como sugestão.
  const porNome = new Map(cargosRh.map((c) => [normalizar(c.nome), c]));
  const referencia = cargosRh[0];
  const novos = v.valor.degraus.filter((d) => d.criado_por === "ia");
  let escadaId: string | null = null;
  try {
    if (novos.length) {
      const { data, error } = await doUsuario
        .from("cargos")
        .insert(novos.map((d, i) => ({
          empresa_id: empresaId,
          nome: d.nome,
          nivel_ordem: 100 + i,
          descricao: d.descricao || null,
          area_id: referencia?.area_id ?? null,
          cbo_id: referencia?.cbo_id ?? null,
          origem: d.fontes,
          criado_por: "ia",
        })))
        .select("id, nome, nivel_ordem, criado_por, area_id, cbo_id");
      erroDoBanco(error, "Não foi possível criar os degraus sugeridos");
      for (const c of (data ?? []) as Cargo[]) porNome.set(normalizar(c.nome), c);
    }
    const idDoDegrau = (nome: string) => porNome.get(normalizar(nome))!.id;
    // A ordem da escada vira a ordem dos níveis na carreira.
    await Promise.all(v.valor.degraus.map((d, i) => doUsuario.from("cargos").update({ nivel_ordem: i + 1 }).eq("id", idDoDegrau(d.nome))));

    const especializacoes = new Map<string, string>();
    for (const grupo of new Set(COMPORTAMENTOS_SFIA.map((c) => c.especializacao))) {
      especializacoes.set(grupo, await especializacao(doUsuario, "comportamental", "Comportamentais", grupo));
    }
    const descricaoSfia = new Map(comportamentos.map((c) => [c.codigo, c.descricao]));
    const idCompetencia = await garantirCompetencias(
      doUsuario,
      empresaId,
      COMPORTAMENTOS_SFIA.map((c) => ({ nome: c.nome, tipo: "comportamental", descricao: descricaoSfia.get(c.codigo) ?? "", especializacao_id: especializacoes.get(c.especializacao)! })),
    );

    const { data: criada, error } = await doUsuario
      .from("escadas")
      .insert({
        empresa_id: empresaId,
        versao: await proximaVersao(doUsuario, "escadas", ["empresa_id", empresaId]),
        status: "rascunho",
        gerado_por_ia: true,
        modelo_ia: resposta.modelo,
        resumo: v.valor.resumo,
      })
      .select("id")
      .single();
    erroDoBanco(error, "Não foi possível criar o rascunho da escada");
    escadaId = criada!.id as string;

    const { error: erroDegraus } = await doUsuario.from("escada_degraus").insert(v.valor.degraus.map((d) => ({
      empresa_id: empresaId, escada_id: escadaId, cargo_id: idDoDegrau(d.nome), sfia_nivel: d.sfia_nivel,
      nivel_tecnico_esperado: d.nivel_tecnico_esperado, justificativa: d.justificativa || null, fontes: d.fontes,
    })));
    erroDoBanco(erroDegraus, "Não foi possível gravar os degraus");

    // A régua não depende dos degraus: se a escada aprovada já tem, ela é reaproveitada.
    const reguaAnterior = new Map(
      ((aprovada?.escada_comportamentos ?? []) as { codigo_sfia: string; rubrica: unknown }[])
        .filter((c) => rubricaCompleta(c.rubrica))
        .map((c) => [c.codigo_sfia, c.rubrica]),
    );
    const { error: erroComp } = await doUsuario.from("escada_comportamentos").insert(COMPORTAMENTOS_SFIA.map((c, ordem) => ({
      empresa_id: empresaId, escada_id: escadaId, competencia_id: idCompetencia.get(c.nome), codigo_sfia: c.codigo,
      ordem, rubrica: reguaAnterior.get(c.codigo) ?? {}, fontes: [{ tipo: "sfia", referencia: c.codigo, trecho: null }],
    })));
    erroDoBanco(erroComp, "Não foi possível gravar os comportamentos");
  } catch (erro) {
    if (escadaId) await doUsuario.from("escadas").delete().eq("id", escadaId);
    await doUsuario.from("cargos").delete().eq("criado_por", "ia");
    throw erro;
  }

  return {
    escada_id: escadaId,
    modelo: resposta.modelo,
    avisos: v.avisos,
    degraus_sugeridos: novos.map((d) => d.nome),
    proxima: "grade" as EtapaEscada,
  };
}

interface Rascunho {
  id: string;
  escada_degraus: { cargo_id: string; sfia_nivel: number; nivel_tecnico_esperado: string; cargos: { nome: string; descricao: string | null; nivel_ordem: number } }[];
  escada_comportamentos: { id: string; competencia_id: string; codigo_sfia: string; rubrica: unknown }[];
}

async function rascunhoDaEscada(doUsuario: SupabaseClient): Promise<Rascunho> {
  const { data, error } = await doUsuario
    .from("escadas")
    .select("id, escada_degraus(cargo_id, sfia_nivel, nivel_tecnico_esperado, cargos(nome, descricao, nivel_ordem)), escada_comportamentos(id, competencia_id, codigo_sfia, rubrica)")
    .eq("status", "rascunho")
    .maybeSingle();
  erroDoBanco(error, "Não foi possível ler o rascunho da escada");
  if (!data) throw new ErroHttp(409, "Não há rascunho da escada. Comece gerando os degraus.");
  const r = data as unknown as Rascunho;
  r.escada_degraus.sort((a, b) => a.cargos.nivel_ordem - b.cargos.nivel_ordem);
  return r;
}

const proximaDepoisDaGrade = (r: Rascunho): EtapaEscada | null =>
  r.escada_comportamentos.every((c) => rubricaCompleta(c.rubrica)) ? null : "regua";

// ---------- gerar-escada, etapa 2: grade ----------

async function gerarGrade(doUsuario: SupabaseClient, admin: SupabaseClient, empresaId: string) {
  const [r, m] = await Promise.all([rascunhoDaEscada(doUsuario), material(doUsuario)]);
  const comportamentos = m.referencias.filter((x) => x.tipo === "sfia_comportamento");
  const mensagem = [
    `Degraus, do primeiro ao último:\n${r.escada_degraus.map((d) => `- ${d.cargos.nome} (SFIA ${d.sfia_nivel})${d.cargos.descricao ? `: ${d.cargos.descricao}` : ""}`).join("\n")}`,
    `Comportamentos SFIA (use o código):\n${referenciasParaPrompt(comportamentos)}`,
  ].join("\n\n");

  // Chamadas em paralelo, 6 comportamentos cada: resposta curta chega antes do limite de tempo.
  const degraus = r.escada_degraus.map((d) => ({ nome: d.cargos.nome, sfia_nivel: d.sfia_nivel }));
  const partes = await Promise.all(emGrupos(COMPORTAMENTOS_SFIA.map((c) => c.codigo), 6).map(async (codigos) => {
    const resposta = await gerarJsonComModelo({
      admin, empresaId, funcionalidade: "gerar-escada-grade", tarefa: "julgamento",
      sistema: SISTEMA_GRADE, mensagem: `${mensagem}\n\nResponda só para estes códigos: ${codigos.join(", ")}.`,
      esquema: ESQUEMA_GRADE, raciocinio: "baixo", maxTokens: 3000,
    });
    const v = validarGrade(resposta.dados, degraus, codigos);
    if (!v.ok) throw new ErroHttp(422, `A IA não completou a grade. Tente de novo. Detalhes: ${v.erros.slice(0, 3).join("; ")}`);
    return { modelo: resposta.modelo, celulas: v.valor };
  }));
  const resposta = partes[0];
  const celulas = partes.flatMap((p) => p.celulas);

  const cargoDo = new Map(r.escada_degraus.map((d) => [d.cargos.nome, d.cargo_id]));
  const competenciaDo = new Map(r.escada_comportamentos.map((c) => [c.codigo_sfia, c.competencia_id]));
  await doUsuario.from("escada_pesos").delete().eq("escada_id", r.id);
  const { error } = await doUsuario.from("escada_pesos").insert(celulas.map((g) => ({
    empresa_id: empresaId, escada_id: r.id, cargo_id: cargoDo.get(g.degrau), competencia_id: competenciaDo.get(g.codigo),
    peso: g.peso, nivel_esperado: g.nivel_esperado, justificativa: null,
  })));
  erroDoBanco(error, "Não foi possível gravar a grade");

  return { escada_id: r.id, modelo: resposta.modelo, avisos: [] as string[], degraus_sugeridos: [] as string[], proxima: proximaDepoisDaGrade(r) };
}

// ---------- gerar-escada, etapa 3: régua ----------

async function gerarRegua(doUsuario: SupabaseClient, admin: SupabaseClient, empresaId: string) {
  const [r, m] = await Promise.all([rascunhoDaEscada(doUsuario), material(doUsuario)]);
  const faltam = r.escada_comportamentos.filter((c) => !rubricaCompleta(c.rubrica));
  if (faltam.length === 0) return { escada_id: r.id, modelo: modeloPrevisto("julgamento"), avisos: [], degraus_sugeridos: [], proxima: null };

  const referencia = new Map(m.referencias.filter((x) => x.tipo === "sfia_comportamento").map((x) => [x.codigo, x]));
  const respostas = await Promise.all(emGrupos(faltam, 4).map(async (parte) => {
    const codigos = parte.map((c) => c.codigo_sfia);
    const resposta = await gerarJsonComModelo({
      admin, empresaId, funcionalidade: "gerar-escada-regua", tarefa: "julgamento", sistema: SISTEMA_REGUA,
      mensagem: `Comportamentos SFIA:\n${referenciasParaPrompt(codigos.map((c) => referencia.get(c)!).filter(Boolean))}`,
      esquema: ESQUEMA_REGUA, raciocinio: "baixo", maxTokens: 6000,
    });
    const v = validarReguaComportamentos(resposta.dados, codigos);
    if (!v.ok) throw new ErroHttp(422, `A IA não escreveu a régua completa. Tente de novo. Detalhes: ${v.erros.join("; ")}`);
    return { modelo: resposta.modelo, itens: v.valor };
  }));

  const idDo = new Map(r.escada_comportamentos.map((c) => [c.codigo_sfia, c.id]));
  const gravacoes = await Promise.all(
    respostas.flatMap((x) => x.itens).map((i) => doUsuario.from("escada_comportamentos").update({ rubrica: i.rubrica }).eq("id", idDo.get(i.codigo))),
  );
  for (const g of gravacoes) erroDoBanco(g.error, "Não foi possível gravar a régua");

  return { escada_id: r.id, modelo: respostas[0].modelo, avisos: [], degraus_sugeridos: [], proxima: null };
}

function gerarEscada(doUsuario: SupabaseClient, admin: SupabaseClient, empresaId: string, etapa: EtapaEscada) {
  if (etapa === "grade") return gerarGrade(doUsuario, admin, empresaId);
  if (etapa === "regua") return gerarRegua(doUsuario, admin, empresaId);
  return gerarDegraus(doUsuario, admin, empresaId);
}

// ---------- gerar-perfil: etapa 1 competências, etapa 2 rubricas ----------

async function gerarCompetenciasDoPerfil(doUsuario: SupabaseClient, admin: SupabaseClient, empresaId: string, categoria: string, comum: boolean) {
  const [m, { data: base }, { data: daEmpresa }] = await Promise.all([
    material(doUsuario),
    doUsuario.from("catalogo_base").select("especializacao, competencia, descricao").eq("categoria", categoria).eq("tipo", "tecnica"),
    doUsuario.from("competencias").select("nome, especializacoes!inner(nome, categorias!inner(nome))").eq("especializacoes.categorias.nome", categoria),
  ]);

  const linhasEmpresa = (daEmpresa ?? []).map((c) => {
    const e = c.especializacoes as unknown as { nome: string };
    return `- ${e.nome}: ${c.nome}`;
  });
  const mensagem = [
    `Categoria: ${categoria}.`,
    linhasEmpresa.length ? `Competências que a empresa já tem nesta categoria:\n${linhasEmpresa.join("\n")}` : "",
    (base ?? []).length ? `Catálogo base desta categoria (especialização: competência):\n${(base ?? []).map((b) => `- ${b.especializacao}: ${b.competencia}. ${b.descricao ?? ""}`).join("\n")}` : "",
    `Habilidades SFIA e ocupações CBO:\n${referenciasParaPrompt(m.referencias.filter((r) => r.tipo !== "sfia_comportamento"))}`,
    m.documentos.length ? `Documentos da empresa (cite pelo id):\n${documentosParaPrompt(m.documentos)}` : "",
  ].filter(Boolean).join("\n\n");

  const resposta = await gerarJsonComModelo({
    admin, empresaId, funcionalidade: "gerar-perfil", tarefa: "julgamento", sistema: SISTEMA_PERFIL,
    mensagem, esquema: ESQUEMA_PERFIL_COMPETENCIAS, raciocinio: "baixo", maxTokens: 8000,
  });
  const v = validarPerfilGerado(resposta.dados, m.contexto, { comRubrica: false });
  if (!v.ok) throw new ErroHttp(422, `A IA não montou um perfil com fontes válidas. Tente de novo. Detalhes: ${v.erros.slice(0, 3).join("; ")}`);

  const especializacoes = new Map<string, string>();
  for (const nome of new Set(v.valor.competencias.map((c) => c.especializacao))) {
    especializacoes.set(nome, await especializacao(doUsuario, "tecnica", categoria, nome));
  }
  const { data: cat, error: erroCat } = await doUsuario.from("categorias").select("id").ilike("nome", categoria).single();
  erroDoBanco(erroCat, "Não foi possível ler a categoria");
  const categoriaId = cat!.id as string;

  await doUsuario.from("perfis_tecnicos").delete().eq("categoria_id", categoriaId).eq("status", "rascunho");

  const idCompetencia = await garantirCompetencias(
    doUsuario,
    empresaId,
    v.valor.competencias.map((c) => ({ nome: c.nome, tipo: "tecnica", descricao: c.descricao, especializacao_id: especializacoes.get(c.especializacao)! })),
  );

  const { data: criado, error } = await doUsuario
    .from("perfis_tecnicos")
    .insert({
      empresa_id: empresaId,
      categoria_id: categoriaId,
      versao: await proximaVersao(doUsuario, "perfis_tecnicos", ["categoria_id", categoriaId]),
      status: "rascunho",
      comum,
      gerado_por_ia: true,
      modelo_ia: resposta.modelo,
      resumo: v.valor.resumo,
    })
    .select("id")
    .single();
  erroDoBanco(error, "Não foi possível criar o rascunho do perfil");
  const perfilId = criado!.id as string;

  const { error: erroItens } = await doUsuario.from("perfil_competencias").insert(
    v.valor.competencias.map((c, ordem) => ({
      empresa_id: empresaId, perfil_id: perfilId, competencia_id: idCompetencia.get(c.nome), peso: c.peso,
      justificativa_peso: c.justificativa_peso || null, fontes: c.fontes, rubrica: c.rubrica ?? {}, ordem,
    })),
  );
  if (erroItens) {
    await doUsuario.from("perfis_tecnicos").delete().eq("id", perfilId);
    erroDoBanco(erroItens, "Não foi possível gravar as competências do perfil");
  }

  return { perfil_id: perfilId, modelo: resposta.modelo, avisos: v.avisos, proxima: "rubricas" as const };
}

async function gerarRubricasDoPerfil(doUsuario: SupabaseClient, admin: SupabaseClient, empresaId: string, perfilId: string) {
  const { data, error } = await doUsuario
    .from("perfis_tecnicos")
    .select("id, status, categorias(nome), perfil_competencias(id, rubrica, competencias(nome, descricao))")
    .eq("id", perfilId)
    .single();
  erroDoBanco(error, "Não foi possível ler o perfil");
  const perfil = data as unknown as {
    status: string;
    categorias: { nome: string };
    perfil_competencias: { id: string; rubrica: unknown; competencias: { nome: string; descricao: string | null } }[];
  };
  if (perfil.status !== "rascunho") throw new ErroHttp(409, "Só um rascunho recebe rubricas novas.");

  const faltam = perfil.perfil_competencias.filter((i) => !rubricaCompleta(i.rubrica));
  if (faltam.length === 0) return { perfil_id: perfilId, modelo: modeloPrevisto("julgamento"), avisos: [], proxima: null };

  const respostas = await Promise.all(emGrupos(faltam, 4).map(async (parte) => {
    const nomes = parte.map((i) => i.competencias.nome);
    const resposta = await gerarJsonComModelo({
      admin, empresaId, funcionalidade: "gerar-perfil-rubricas", tarefa: "julgamento", sistema: SISTEMA_RUBRICAS,
      mensagem: `Categoria: ${perfil.categorias.nome}.\nCompetências:\n${parte.map((i) => `- ${i.competencias.nome}${i.competencias.descricao ? `: ${i.competencias.descricao}` : ""}`).join("\n")}`,
      esquema: ESQUEMA_RUBRICAS, raciocinio: "baixo", maxTokens: 6000,
    });
    const v = validarRubricasPorNome(resposta.dados, nomes);
    if (!v.ok) throw new ErroHttp(422, `A IA não escreveu todas as rubricas. Tente de novo. Detalhes: ${v.erros.join("; ")}`);
    return { modelo: resposta.modelo, rubricas: v.valor };
  }));

  const idDo = new Map(faltam.map((i) => [i.competencias.nome, i.id]));
  const gravacoes = await Promise.all(
    respostas.flatMap((x) => [...x.rubricas.entries()]).map(([nome, rubrica]) =>
      doUsuario.from("perfil_competencias").update({ rubrica }).eq("id", idDo.get(nome))
    ),
  );
  for (const g of gravacoes) erroDoBanco(g.error, "Não foi possível gravar as rubricas");

  return { perfil_id: perfilId, modelo: respostas[0].modelo, avisos: [], proxima: null };
}

servir("modelos-carreira", { perfis: ["rh"] }, async ({ corpo, pessoa, doUsuario, admin }) => {
  switch (corpo.acao) {
    case "preparar":
      return await preparar(doUsuario, corpo.camada === "perfil" ? "perfil" : "escada", typeof corpo.categoria === "string" ? corpo.categoria : null);
    case "gerar-escada": {
      const etapa: EtapaEscada = corpo.etapa === "grade" || corpo.etapa === "regua" ? corpo.etapa : "degraus";
      return await gerarEscada(doUsuario, admin, pessoa.empresa_id, etapa);
    }
    case "gerar-perfil":
      if (corpo.etapa === "rubricas") {
        return await gerarRubricasDoPerfil(doUsuario, admin, pessoa.empresa_id, texto(corpo, "perfil_id", "o perfil"));
      }
      return await gerarCompetenciasDoPerfil(doUsuario, admin, pessoa.empresa_id, texto(corpo, "categoria", "a categoria"), corpo.comum === true);
    default:
      throw new ErroHttp(400, "Ação desconhecida.");
  }
});
