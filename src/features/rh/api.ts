// Acesso a dados do fluxo do RH (docs/plano-implementacao.md, seção 3).
// Única camada desta feature que fala com o Supabase.

import { db, garantir } from "@/shared/lib/supabase";
import { invocarFuncao, TEMPO_IA_MS } from "@/shared/lib/invokeFunction";
import type { Json } from "@/shared/lib/database.types";

export const BUCKET_DOCUMENTOS = "documentos-rh";
export const TIPOS_ACEITOS = ["application/pdf", "text/plain", "text/markdown"];
export const NIVEIS = ["M1", "M2", "M3", "M4"] as const;

export type Peso = 1 | 2 | 3;

export interface Fonte {
  tipo: "documento" | "cbo" | "sfia" | "rh";
  referencia: string;
  trecho?: string | null;
}

// ---------- Empresa ----------

export async function buscarEmpresa() {
  return garantir(
    await db.from("empresas").select("id, nome, missao, valores").single(),
    "Não foi possível carregar a empresa",
  );
}

// ---------- Documentos ----------

export async function listarDocumentos() {
  return garantir(
    await db
      .from("documentos_rh")
      .select("id, titulo, tipo_arquivo, arquivo_path, status_extracao, erro, criado_em")
      .order("criado_em", { ascending: false }),
    "Não foi possível listar os documentos",
  );
}

function tipoDoArquivo(arquivo: File): string {
  if (arquivo.type) return arquivo.type;
  return arquivo.name.toLowerCase().endsWith(".md") ? "text/markdown" : "text/plain";
}

export async function enviarDocumento(empresaId: string, arquivo: File) {
  const tipo = tipoDoArquivo(arquivo);
  if (!TIPOS_ACEITOS.includes(tipo)) throw new Error(`${arquivo.name}: envie PDF, TXT ou MD.`);

  const nomeSeguro = arquivo.name.normalize("NFD").replace(/[^\w.-]+/g, "_");
  const caminho = `${empresaId}/${crypto.randomUUID()}-${nomeSeguro}`;

  const envio = await db.storage.from(BUCKET_DOCUMENTOS).upload(caminho, arquivo, { contentType: tipo });
  if (envio.error) throw new Error(`${arquivo.name}: não foi possível enviar o arquivo.`);

  const registro = await db
    .from("documentos_rh")
    .insert({ empresa_id: empresaId, titulo: arquivo.name, arquivo_path: caminho, tipo_arquivo: tipo });
  if (registro.error) {
    await db.storage.from(BUCKET_DOCUMENTOS).remove([caminho]);
    throw new Error(`${arquivo.name}: não foi possível registrar o documento.`);
  }
}

export async function removerDocumento(documento: { id: string; arquivo_path: string }) {
  await db.storage.from(BUCKET_DOCUMENTOS).remove([documento.arquivo_path]);
  garantir(await db.from("documentos_rh").delete().eq("id", documento.id), "Não foi possível remover o documento");
}

// ---------- Leitura dos documentos e conferência ----------

export interface ItemTextoProposto {
  texto: string;
  fontes: Fonte[];
}

export interface CargoProposto {
  nome: string;
  nivel_ordem: number;
  area: string | null;
  cbo_codigo: string | null;
  descricao: string;
  fontes: Fonte[];
}

export interface ResultadoLeitura {
  extraidos: { titulo: string; status: string; erro: string | null }[];
  proposta: { missao: ItemTextoProposto | null; valores: ItemTextoProposto | null; cargos: CargoProposto[] } | null;
  avisos: string[];
}

export function lerDocumentos() {
  return invocarFuncao<ResultadoLeitura>("ler-documentos-rh", {}, TEMPO_IA_MS);
}

export interface CargoConferido {
  nome: string;
  nivel_ordem: number;
  area: string | null;
  cbo_id: string | null;
  descricao: string;
  origem: Fonte[];
}

export async function confirmarConferencia(dados: {
  empresaId: string;
  missao: string;
  valores: string;
  cargos: CargoConferido[];
}) {
  garantir(
    await db.from("empresas").update({ missao: dados.missao || null, valores: dados.valores || null }).eq("id", dados.empresaId),
    "Não foi possível salvar missão e valores",
  );
  if (dados.cargos.length === 0) return;

  const nomesAreas = [...new Set(dados.cargos.map((c) => c.area?.trim()).filter((a): a is string => !!a))];
  let areaPorNome = new Map<string, string>();
  if (nomesAreas.length > 0) {
    garantir(
      await db.from("areas").upsert(
        nomesAreas.map((nome) => ({ empresa_id: dados.empresaId, nome })),
        { onConflict: "empresa_id,nome", ignoreDuplicates: true },
      ),
      "Não foi possível salvar as áreas",
    );
    const areas = garantir(await db.from("areas").select("id, nome").in("nome", nomesAreas), "Não foi possível ler as áreas");
    areaPorNome = new Map(areas.map((a) => [a.nome, a.id]));
  }

  garantir(
    await db.from("cargos").upsert(
      dados.cargos.map((c) => ({
        empresa_id: dados.empresaId,
        nome: c.nome.trim(),
        nivel_ordem: c.nivel_ordem,
        area_id: c.area ? areaPorNome.get(c.area.trim()) ?? null : null,
        cbo_id: c.cbo_id,
        descricao: c.descricao || null,
        origem: c.origem as unknown as NonNullable<Json>,
      })),
      { onConflict: "empresa_id,nome", ignoreDuplicates: true },
    ),
    "Não foi possível salvar os cargos",
  );
}

// ---------- Referências, áreas e catálogo ----------

export async function listarReferencias(tipo: "cbo" | "sfia") {
  const consulta = db.from("referencias_publicas").select("id, tipo, codigo, titulo, descricao, url").order("codigo");
  return garantir(
    await (tipo === "cbo" ? consulta.eq("tipo", "cbo") : consulta.neq("tipo", "cbo")),
    "Não foi possível carregar as referências",
  );
}

const SELECAO_COMPETENCIA = "id, nome, tipo, descricao, especializacoes(id, nome, categorias(id, nome, tipo))";

export async function listarCompetencias() {
  return garantir(
    await db.from("competencias").select(SELECAO_COMPETENCIA).order("nome"),
    "Não foi possível carregar o catálogo de competências",
  ) as unknown as CardCompetencia["competencias"][];
}

/** Categorias e especializações da empresa, mais o catálogo base para sugestões. */
export async function listarHierarquia() {
  const [daEmpresa, base] = await Promise.all([
    db.from("categorias").select("id, nome, tipo, especializacoes(id, nome)").order("nome"),
    db.from("catalogo_base").select("tipo, categoria, especializacao, competencia, descricao").order("categoria"),
  ]);
  return {
    daEmpresa: garantir(daEmpresa, "Não foi possível carregar as categorias"),
    base: garantir(base, "Não foi possível carregar o catálogo base"),
  };
}

export interface Classificacao {
  tipo: "tecnica" | "comportamental";
  categoria: string;
  especializacao: string;
}

/** Garante categoria e especialização na empresa (reaproveita as que existem) e devolve o id. */
async function garantirEspecializacao(c: Classificacao) {
  return garantir(
    await db.rpc("garantir_especializacao", {
      p_tipo: c.tipo,
      p_categoria: c.categoria.trim(),
      p_especializacao: c.especializacao.trim(),
    }),
    "Não foi possível salvar a categoria e a especialização",
  );
}

export async function classificarCompetencia(competenciaId: string, classificacao: Classificacao) {
  const especializacaoId = await garantirEspecializacao(classificacao);
  garantir(
    await db.from("competencias").update({ especializacao_id: especializacaoId }).eq("id", competenciaId),
    "Não foi possível classificar a competência",
  );
}

// ---------- Cargos ----------

export async function listarCargos() {
  return garantir(
    await db
      .from("cargos")
      .select("id, nome, nivel_ordem, descricao, cbo_id, origem, referencias_publicas(codigo, titulo), areas(nome), modelos_cargo(id, versao, status, aprovado_em, modelo_competencias(count))")
      .order("nivel_ordem")
      .order("nome"),
    "Não foi possível listar os cargos",
  );
}

export async function definirCboDoCargo(cargoId: string, cboId: string) {
  garantir(await db.from("cargos").update({ cbo_id: cboId }).eq("id", cargoId), "Não foi possível salvar a ocupação CBO");
}

// ---------- Modelos de cargo ----------

export function gerarModeloComIa(cargoId: string) {
  return invocarFuncao<{ modelo_id: string; avisos: string[] }>("gerar-modelo-cargo", { cargo_id: cargoId }, TEMPO_IA_MS);
}

export async function criarModeloEmBranco(empresaId: string, cargoId: string, versaoAnterior: number) {
  const criado = garantir(
    await db
      .from("modelos_cargo")
      .insert({ empresa_id: empresaId, cargo_id: cargoId, versao: versaoAnterior + 1, status: "rascunho" })
      .select("id")
      .single(),
    "Não foi possível criar o rascunho",
  );
  return criado.id;
}

export async function abrirNovaVersao(modeloId: string) {
  return garantir(await db.rpc("nova_versao_modelo", { p_modelo: modeloId }), "Não foi possível abrir a nova versão");
}

export async function buscarModelo(modeloId: string) {
  return garantir(
    await db
      .from("modelos_cargo")
      .select(
        "id, versao, status, resumo, gerado_por_ia, aprovado_em, cargo_id, " +
          "cargos(nome, nivel_ordem, referencias_publicas(codigo, titulo)), " +
          `modelo_competencias(id, peso, justificativa_peso, ordem, fontes, competencias(${SELECAO_COMPETENCIA}), rubricas(id, nivel, acao_observavel))`,
      )
      .eq("id", modeloId)
      .single(),
    "Não foi possível carregar o modelo",
  ) as unknown as ModeloDetalhado;
}

export interface CardCompetencia {
  id: string;
  peso: Peso;
  justificativa_peso: string | null;
  ordem: number;
  fontes: Fonte[];
  competencias: {
    id: string;
    nome: string;
    tipo: "tecnica" | "comportamental";
    descricao: string | null;
    /** Hierarquia: categoria > especialização > competência (null = sem classificação). */
    especializacoes: {
      id: string;
      nome: string;
      categorias: { id: string; nome: string; tipo: "tecnica" | "comportamental" } | null;
    } | null;
  };
  rubricas: { id: string; nivel: (typeof NIVEIS)[number]; acao_observavel: string }[];
}

export interface ModeloDetalhado {
  id: string;
  versao: number;
  status: "rascunho" | "aprovado" | "arquivado";
  resumo: string | null;
  gerado_por_ia: boolean;
  aprovado_em: string | null;
  cargo_id: string;
  cargos: { nome: string; nivel_ordem: number; referencias_publicas: { codigo: string; titulo: string } | null };
  modelo_competencias: CardCompetencia[];
}

export async function mudarPeso(cardId: string, peso: Peso) {
  garantir(await db.from("modelo_competencias").update({ peso }).eq("id", cardId), "Não foi possível mudar o peso");
}

export async function salvarRubrica(rubricaId: string, acaoObservavel: string) {
  garantir(
    await db.from("rubricas").update({ acao_observavel: acaoObservavel }).eq("id", rubricaId),
    "Não foi possível salvar a rubrica",
  );
}

export async function removerCard(cardId: string) {
  garantir(await db.from("modelo_competencias").delete().eq("id", cardId), "Não foi possível remover a competência");
}

export type CompetenciaParaAdicionar =
  | { id: string }
  | (Classificacao & { nome: string; descricao: string });

/** Card criado pelo RH no editor: fonte "definida pelo RH" e rubrica a preencher. */
export async function adicionarCard(dados: {
  empresaId: string;
  modeloId: string;
  ordem: number;
  competencia: CompetenciaParaAdicionar;
}) {
  let competenciaId: string;
  if ("id" in dados.competencia) {
    competenciaId = dados.competencia.id;
  } else {
    const { nome, descricao, ...classificacao } = dados.competencia;
    const especializacaoId = await garantirEspecializacao(classificacao);
    const nova = garantir(
      await db
        .from("competencias")
        .insert({
          empresa_id: dados.empresaId,
          nome,
          descricao,
          tipo: classificacao.tipo,
          especializacao_id: especializacaoId,
        })
        .select("id")
        .single(),
      "Já existe uma competência com esse nome no catálogo",
    );
    competenciaId = nova.id;
  }

  const card = garantir(
    await db
      .from("modelo_competencias")
      .insert({
        empresa_id: dados.empresaId,
        modelo_cargo_id: dados.modeloId,
        competencia_id: competenciaId,
        peso: 2,
        ordem: dados.ordem,
        fontes: [{ tipo: "rh", referencia: "rh", trecho: null }],
      })
      .select("id")
      .single(),
    "Esta competência já está no modelo",
  );

  garantir(
    await db.from("rubricas").insert(
      NIVEIS.map((nivel) => ({ empresa_id: dados.empresaId, modelo_competencia_id: card.id, nivel, acao_observavel: "" })),
    ),
    "Não foi possível criar a rubrica",
  );
}

export async function aprovarModelo(modeloId: string) {
  const resultado = await db.rpc("aprovar_modelo", { p_modelo: modeloId });
  // As mensagens de aprovar_modelo explicam o que falta (rubrica vazia, sem competências).
  if (resultado.error) throw new Error(resultado.error.message);
}

/** Apaga todas as versões do modelo do cargo; o cargo continua, sem modelo. */
export async function apagarModeloDoCargo(cargoId: string) {
  const resultado = await db.rpc("apagar_modelo_do_cargo", { p_cargo: cargoId });
  // A mensagem do banco explica por que não dá (ex.: há pessoas no cargo).
  if (resultado.error) throw new Error(resultado.error.message);
}

export async function descartarRascunho(modeloId: string) {
  garantir(await db.from("modelos_cargo").delete().eq("id", modeloId), "Não foi possível descartar o rascunho");
}

// ---------- Escada de carreira e perfis técnicos (ADR 0009) ----------

export type NivelM = (typeof NIVEIS)[number];
export type PesoEscada = 1 | 2 | 3 | 4;
export type Rubrica = Partial<Record<NivelM, string>>;

/** O que a IA vai ler e qual modelo vai responder; a tela mostra antes e durante a geração. */
export interface FontesDaGeracao {
  modelo: string;
  documentos: string[];
  cbo: string[];
  sfia: string[];
  cargos_rh?: string[];
  catalogo?: string[];
}

export function prepararGeracao(camada: "escada" | "perfil", categoria?: string) {
  return invocarFuncao<FontesDaGeracao>("modelos-carreira", { acao: "preparar", camada, categoria });
}

/**
 * A escada é gerada em três etapas, cada uma num pedido curto (um pedido só
 * passava do limite de tempo do servidor). Cada etapa grava o que fez, então
 * dá para continuar de onde parou.
 */
export type EtapaEscada = "degraus" | "grade" | "regua";
export const ETAPAS_ESCADA: { etapa: EtapaEscada; rotulo: string }[] = [
  { etapa: "degraus", rotulo: "Degraus" },
  { etapa: "grade", rotulo: "Peso de cada comportamento" },
  { etapa: "regua", rotulo: "Régua M1 a M4" },
];

interface ResultadoEtapaEscada {
  escada_id: string;
  modelo: string;
  avisos: string[];
  degraus_sugeridos: string[];
  proxima: EtapaEscada | null;
}

export async function gerarEscadaPorEtapas(inicio: EtapaEscada, aoComecarEtapa: (etapa: EtapaEscada) => void) {
  let etapa: EtapaEscada | null = inicio;
  const avisos: string[] = [];
  const sugeridos: string[] = [];
  let modelo = "";
  while (etapa) {
    aoComecarEtapa(etapa);
    const r: ResultadoEtapaEscada = await invocarFuncao<ResultadoEtapaEscada>("modelos-carreira", { acao: "gerar-escada", etapa }, TEMPO_IA_MS);
    avisos.push(...r.avisos);
    sugeridos.push(...r.degraus_sugeridos);
    if (etapa === "degraus" || !modelo) modelo = r.modelo;
    etapa = r.proxima;
  }
  return { modelo, avisos, degraus_sugeridos: sugeridos };
}

/** Etapa em que um rascunho parou: grade incompleta ou régua sem texto. Null se está completo. */
export function etapaPendente(escada: Escada): EtapaEscada | null {
  if (escada.status !== "rascunho") return null;
  if (escada.pesos.length < escada.degraus.length * escada.comportamentos.length) return "grade";
  const completa = (r: Rubrica) => NIVEIS.every((n) => (r[n] ?? "").trim() !== "");
  if (escada.comportamentos.some((c) => !completa(c.rubrica))) return "regua";
  return null;
}

export type EtapaPerfil = "competencias" | "rubricas";

/** Perfil em duas etapas: competências com peso e fonte, depois as rubricas. */
export async function gerarPerfilPorEtapas(
  dados: { categoria: string; comum: boolean; perfilId?: string },
  aoComecarEtapa: (etapa: EtapaPerfil) => void,
) {
  let perfilId = dados.perfilId;
  let modelo = "";
  const avisos: string[] = [];
  if (!perfilId) {
    aoComecarEtapa("competencias");
    const r = await invocarFuncao<{ perfil_id: string; modelo: string; avisos: string[] }>(
      "modelos-carreira",
      { acao: "gerar-perfil", categoria: dados.categoria, comum: dados.comum },
      TEMPO_IA_MS,
    );
    perfilId = r.perfil_id;
    modelo = r.modelo;
    avisos.push(...r.avisos);
  }
  aoComecarEtapa("rubricas");
  const r = await invocarFuncao<{ modelo: string }>(
    "modelos-carreira",
    { acao: "gerar-perfil", etapa: "rubricas", perfil_id: perfilId },
    TEMPO_IA_MS,
  );
  return { perfil_id: perfilId, modelo: modelo || r.modelo, avisos };
}

export interface Escada {
  id: string;
  versao: number;
  status: "rascunho" | "aprovado" | "arquivado";
  gerado_por_ia: boolean;
  modelo_ia: string | null;
  resumo: string | null;
  aprovado_em: string | null;
  degraus: {
    id: string;
    cargo_id: string;
    sfia_nivel: number;
    nivel_tecnico_esperado: NivelM;
    justificativa: string | null;
    fontes: Fonte[];
    cargo: { nome: string; nivel_ordem: number; criado_por: "rh" | "ia"; descricao: string | null };
  }[];
  comportamentos: { id: string; competencia_id: string; codigo_sfia: string | null; ordem: number; rubrica: Rubrica; nome: string }[];
  pesos: { id: string; cargo_id: string; competencia_id: string; peso: PesoEscada; nivel_esperado: NivelM; justificativa: string | null }[];
}

/** A escada aprovada e o rascunho em edição (cada um pode faltar). */
export async function buscarEscadas(): Promise<{ aprovada: Escada | null; rascunho: Escada | null }> {
  const linhas = garantir(
    await db
      .from("escadas")
      .select(
        "id, versao, status, gerado_por_ia, modelo_ia, resumo, aprovado_em, " +
          "escada_degraus(id, cargo_id, sfia_nivel, nivel_tecnico_esperado, justificativa, fontes, cargos(nome, nivel_ordem, criado_por, descricao)), " +
          "escada_comportamentos(id, competencia_id, codigo_sfia, ordem, rubrica, competencias(nome)), " +
          "escada_pesos(id, cargo_id, competencia_id, peso, nivel_esperado, justificativa)",
      )
      .in("status", ["rascunho", "aprovado"]),
    "Não foi possível carregar a escada de carreira",
  ) as unknown as (Omit<Escada, "degraus" | "comportamentos" | "pesos"> & {
    escada_degraus: (Omit<Escada["degraus"][number], "cargo"> & { cargos: Escada["degraus"][number]["cargo"] })[];
    escada_comportamentos: (Omit<Escada["comportamentos"][number], "nome"> & { competencias: { nome: string } | null })[];
    escada_pesos: Escada["pesos"];
  })[];

  const montar = (status: string): Escada | null => {
    const e = linhas.find((l) => l.status === status);
    if (!e) return null;
    const { escada_degraus, escada_comportamentos, escada_pesos, ...resto } = e;
    return {
      ...resto,
      degraus: escada_degraus
        .map(({ cargos, ...d }) => ({ ...d, cargo: cargos }))
        .sort((a, b) => a.cargo.nivel_ordem - b.cargo.nivel_ordem),
      comportamentos: escada_comportamentos
        .map(({ competencias, ...c }) => ({ ...c, nome: competencias?.nome ?? c.codigo_sfia ?? "" }))
        .sort((a, b) => a.ordem - b.ordem),
      pesos: escada_pesos,
    };
  };
  return { aprovada: montar("aprovado"), rascunho: montar("rascunho") };
}

export async function mudarCelulaEscada(pesoId: string, mudanca: { peso?: PesoEscada; nivel_esperado?: NivelM }) {
  garantir(await db.from("escada_pesos").update(mudanca).eq("id", pesoId), "Não foi possível salvar a célula");
}

export async function mudarDegrau(degrauId: string, mudanca: { nivel_tecnico_esperado?: NivelM; sfia_nivel?: number }) {
  garantir(await db.from("escada_degraus").update(mudanca).eq("id", degrauId), "Não foi possível salvar o degrau");
}

export async function salvarReguaComportamento(comportamentoId: string, rubrica: Rubrica) {
  garantir(
    await db.from("escada_comportamentos").update({ rubrica: rubrica as NonNullable<Json> }).eq("id", comportamentoId),
    "Não foi possível salvar a régua",
  );
}

/** Mensagens das funções de aprovação explicam o que falta; por isso vão direto para a tela. */
async function rpcComMensagem<T>(chamada: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await chamada;
  if (error) throw new Error(error.message);
  return data as T;
}

export const aprovarEscada = (id: string) => rpcComMensagem(db.rpc("aprovar_escada", { p_escada: id }));
export const novaVersaoEscada = (id: string) => rpcComMensagem(db.rpc("nova_versao_escada", { p_escada: id }));
export const aprovarPerfil = (id: string) => rpcComMensagem(db.rpc("aprovar_perfil", { p_perfil: id }));
export const novaVersaoPerfil = (id: string) => rpcComMensagem(db.rpc("nova_versao_perfil", { p_perfil: id }));

export async function descartarEscada(id: string) {
  garantir(await db.from("escadas").delete().eq("id", id), "Não foi possível descartar o rascunho");
  // Degraus sugeridos pela IA só existem enquanto o rascunho existe.
  garantir(await db.from("cargos").delete().eq("criado_por", "ia"), "Não foi possível remover os degraus sugeridos");
}

export interface PerfilResumo {
  id: string;
  categoria_id: string;
  versao: number;
  status: "rascunho" | "aprovado" | "arquivado";
  comum: boolean;
  modelo_ia: string | null;
  aprovado_em: string | null;
  categoria: string;
  total: number;
}

export async function listarPerfis(): Promise<PerfilResumo[]> {
  const linhas = garantir(
    await db
      .from("perfis_tecnicos")
      .select("id, categoria_id, versao, status, comum, modelo_ia, aprovado_em, categorias(nome), perfil_competencias(count)")
      .in("status", ["rascunho", "aprovado"]),
    "Não foi possível listar os perfis técnicos",
  );
  return linhas.map(({ categorias, perfil_competencias, ...p }) => ({
    ...(p as Omit<PerfilResumo, "categoria" | "total">),
    categoria: (categorias as { nome: string } | null)?.nome ?? "",
    total: (perfil_competencias as unknown as { count: number }[])?.[0]?.count ?? 0,
  }));
}

export interface ItemPerfil {
  id: string;
  peso: PesoEscada;
  justificativa_peso: string | null;
  fontes: Fonte[];
  rubrica: Rubrica;
  ordem: number;
  competencias: { nome: string; descricao: string | null; especializacoes: { nome: string } | null };
}

export interface PerfilDetalhado extends Omit<PerfilResumo, "total" | "categoria"> {
  resumo: string | null;
  categorias: { nome: string };
  perfil_competencias: ItemPerfil[];
}

export async function buscarPerfil(id: string) {
  const perfil = garantir(
    await db
      .from("perfis_tecnicos")
      .select(
        "id, categoria_id, versao, status, comum, modelo_ia, aprovado_em, resumo, categorias(nome), " +
          "perfil_competencias(id, peso, justificativa_peso, fontes, rubrica, ordem, competencias(nome, descricao, especializacoes(nome)))",
      )
      .eq("id", id)
      .single(),
    "Não foi possível carregar o perfil técnico",
  ) as unknown as PerfilDetalhado;
  perfil.perfil_competencias.sort((a, b) => a.ordem - b.ordem);
  return perfil;
}

export async function mudarItemPerfil(itemId: string, mudanca: { peso?: PesoEscada; rubrica?: Rubrica }) {
  garantir(
    await db.from("perfil_competencias").update(mudanca as { peso?: number; rubrica?: NonNullable<Json> }).eq("id", itemId),
    "Não foi possível salvar a competência",
  );
}

export async function removerItemPerfil(itemId: string) {
  garantir(await db.from("perfil_competencias").delete().eq("id", itemId), "Não foi possível remover a competência");
}

export async function marcarPerfilComum(perfilId: string, comum: boolean) {
  garantir(await db.from("perfis_tecnicos").update({ comum }).eq("id", perfilId), "Não foi possível mudar o perfil");
}

export async function descartarPerfil(id: string) {
  garantir(await db.from("perfis_tecnicos").delete().eq("id", id), "Não foi possível descartar o rascunho");
}

/** Modelos que valem hoje: um por degrau e perfil técnico, compostos na aprovação. */
export async function listarModelosCompostos() {
  const linhas = garantir(
    await db
      .from("modelos_cargo")
      .select("id, versao, modelo_ia, aprovado_em, chave_composicao, cargos(nome, nivel_ordem), categorias(nome), modelo_competencias(count)")
      .eq("status", "aprovado"),
    "Não foi possível listar os modelos",
  );
  return linhas
    .map((m) => ({
      id: m.id,
      versao: m.versao,
      composto: !!m.chave_composicao,
      modelo_ia: m.modelo_ia,
      cargo: (m.cargos as { nome: string; nivel_ordem: number } | null) ?? { nome: "", nivel_ordem: 0 },
      perfil: (m.categorias as { nome: string } | null)?.nome ?? null,
      total: (m.modelo_competencias as unknown as { count: number }[])?.[0]?.count ?? 0,
    }))
    .sort((a, b) => a.cargo.nivel_ordem - b.cargo.nivel_ordem || (a.perfil ?? "").localeCompare(b.perfil ?? "", "pt-BR"));
}

// ---------- Líderes ----------

export async function listarLideres() {
  const linhas = garantir(
    await db
      .from("perfis")
      .select("pessoas(id, nome, email, primeiro_acesso, usuario_jira)")
      .eq("perfil", "lider"),
    "Não foi possível listar os líderes",
  );
  return linhas
    .map((linha) => linha.pessoas)
    .filter((pessoa): pessoa is NonNullable<typeof pessoa> => !!pessoa)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function convidarLider(dados: { nome: string; email: string; usuario_jira?: string }) {
  return invocarFuncao<{ pessoa_id: string; senha_temporaria: string }>("convidar-lider", dados);
}
