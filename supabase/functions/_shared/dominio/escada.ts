// Escada de carreira e perfis técnicos gerados pela IA (ADR 0009). O cargo é a
// soma de duas camadas: o degrau da escada (comportamentos, com peso de 1 a 4 e
// nível esperado) e o perfil técnico da categoria (competências técnicas). As
// validações garantem que os cargos do RH ficam na escada, que a grade está
// completa e que nada entra sem fonte real.

import { ESQUEMA_FONTE, type ContextoFontes, type Fonte, filtrarFontes } from "./fontes.ts";
import { normalizar } from "./texto.ts";

export const NIVEIS_M = ["M1", "M2", "M3", "M4"] as const;
export type NivelM = (typeof NIVEIS_M)[number];
export type Rubrica = Record<NivelM, string>;

/** Os 12 comportamentos SFIA, agrupados nas especializações da categoria "Comportamentais". */
export const COMPORTAMENTOS_SFIA: { codigo: string; nome: string; especializacao: string }[] = [
  { codigo: "COLL", nome: "Colaboração", especializacao: "Relacionamento" },
  { codigo: "COMM", nome: "Comunicação", especializacao: "Relacionamento" },
  { codigo: "LEAD", nome: "Liderança", especializacao: "Relacionamento" },
  { codigo: "ADAP", nome: "Adaptabilidade", especializacao: "Autogestão" },
  { codigo: "LADV", nome: "Aprendizagem e desenvolvimento", especializacao: "Autogestão" },
  { codigo: "PLAN", nome: "Planejamento", especializacao: "Autogestão" },
  { codigo: "PROB", nome: "Resolução de problemas", especializacao: "Raciocínio" },
  { codigo: "DECM", nome: "Tomada de decisão", especializacao: "Raciocínio" },
  { codigo: "CRTY", nome: "Criatividade", especializacao: "Raciocínio" },
  { codigo: "IMPM", nome: "Mentalidade de melhoria", especializacao: "Raciocínio" },
  { codigo: "DIGI", nome: "Mentalidade digital", especializacao: "Responsabilidade" },
  { codigo: "SCPE", nome: "Segurança, privacidade e ética", especializacao: "Responsabilidade" },
];

/** Régua única M1 a M4 da escada inteira, ligada aos níveis SFIA. */
export const REGUA_SFIA: Record<NivelM, string> = {
  M1: "SFIA 1 e 2: segue orientação, aprende o básico",
  M2: "SFIA 3: aplica com autonomia em problemas comuns",
  M3: "SFIA 4: resolve problemas complexos e orienta outras pessoas",
  M4: "SFIA 5 em diante: referência, influencia o time e a área",
};

const ehNivel = (v: unknown): v is NivelM => typeof v === "string" && (NIVEIS_M as readonly string[]).includes(v);
const ehPeso = (v: unknown): v is 1 | 2 | 3 | 4 => v === 1 || v === 2 || v === 3 || v === 4;

function rubricaCompleta(r: unknown): r is Rubrica {
  return !!r && typeof r === "object" && NIVEIS_M.every((n) => typeof (r as Record<string, unknown>)[n] === "string" && ((r as Record<string, string>)[n]).trim() !== "");
}

const limparRubrica = (r: Rubrica): Rubrica =>
  Object.fromEntries(NIVEIS_M.map((n) => [n, r[n].trim()])) as Rubrica;

// ---------- Escada ----------

export interface DegrauGerado {
  nome: string;
  /** "rh" = cargo que o RH já cadastrou (tem prioridade); "ia" = sugestão da IA. */
  criado_por: "rh" | "ia";
  descricao: string;
  sfia_nivel: number;
  nivel_tecnico_esperado: NivelM;
  justificativa: string;
  fontes: Fonte[];
}

/** Célula da grade: degrau (pelo nome) x comportamento (pelo código SFIA). */
export interface CelulaGerada {
  degrau: string;
  codigo: string;
  peso: 1 | 2 | 3 | 4;
  nivel_esperado: NivelM;
  justificativa: string;
}

export interface EscadaGerada {
  resumo: string;
  degraus: DegrauGerado[];
  grade: CelulaGerada[];
}

export type Validacao<T> = { ok: true; valor: T; avisos: string[] } | { ok: false; erros: string[] };

/**
 * Valida os degraus da IA. Os cargos do RH entram todos, com o nome do RH e na
 * ordem do RH; a IA só acrescenta degraus que faltam, sempre com fonte.
 */
export function validarDegraus(
  bruto: unknown,
  cargosRh: { nome: string; nivel_ordem: number }[],
  contexto: ContextoFontes,
): Validacao<{ resumo: string; degraus: DegrauGerado[] }> {
  const erros: string[] = [];
  const avisos: string[] = [];
  const b = (bruto ?? {}) as Partial<EscadaGerada>;
  if (!Array.isArray(b.degraus) || b.degraus.length === 0) return { ok: false, erros: ["a escada não tem degraus"] };

  const doRh = new Map(cargosRh.map((c) => [normalizar(c.nome), c]));
  const vistos = new Set<string>();
  const degraus: DegrauGerado[] = [];

  for (const d of b.degraus) {
    const nome = (d?.nome ?? "").trim();
    const chave = normalizar(nome);
    if (!nome || vistos.has(chave)) {
      if (nome) avisos.push(`degrau repetido descartado: ${nome}`);
      continue;
    }
    const rh = doRh.get(chave);
    const sfia = Number(d.sfia_nivel);
    if (!Number.isInteger(sfia) || sfia < 1 || sfia > 7) {
      erros.push(`${nome}: nível SFIA deve ser de 1 a 7`);
      continue;
    }
    if (!ehNivel(d.nivel_tecnico_esperado)) {
      erros.push(`${nome}: nível técnico esperado deve ser M1 a M4`);
      continue;
    }
    const { validas, erros: errosFontes } = filtrarFontes(d.fontes ?? [], contexto);
    if (!rh && validas.length === 0) {
      avisos.push(`degrau sugerido sem fonte válida descartado: ${nome}`);
      continue;
    }
    if (errosFontes.length) avisos.push(`${nome}: ${errosFontes.length} fonte(s) inválida(s) removida(s)`);
    vistos.add(chave);
    degraus.push({
      nome: rh?.nome ?? nome,
      criado_por: rh ? "rh" : "ia",
      descricao: (d.descricao ?? "").trim(),
      sfia_nivel: sfia,
      nivel_tecnico_esperado: d.nivel_tecnico_esperado,
      justificativa: (d.justificativa ?? "").trim(),
      fontes: validas,
    });
  }

  const faltando = cargosRh.filter((c) => !vistos.has(normalizar(c.nome)));
  if (faltando.length) erros.push(`a escada deixou de fora cargos do RH: ${faltando.map((c) => c.nome).join(", ")}`);

  // Cargos do RH mantêm a ordem relativa que o RH definiu.
  const ordemRh = degraus.filter((d) => d.criado_por === "rh").map((d) => doRh.get(normalizar(d.nome))!.nivel_ordem);
  if (ordemRh.some((n, i) => i > 0 && n < ordemRh[i - 1])) erros.push("a escada mudou a ordem dos cargos do RH");

  for (let i = 1; i < degraus.length; i++) {
    if (degraus[i].sfia_nivel < degraus[i - 1].sfia_nivel) {
      avisos.push(`${degraus[i].nome}: nível SFIA menor que o do degrau anterior`);
    }
  }

  if (erros.length) return { ok: false, erros };
  return { ok: true, valor: { resumo: (b.resumo ?? "").trim(), degraus }, avisos };
}

/** Nível esperado pela régua única: SFIA 1 e 2 = M1, 3 = M2, 4 = M3, 5 em diante = M4. */
export function nivelDoSfia(sfia: number): NivelM {
  if (sfia <= 2) return "M1";
  if (sfia === 3) return "M2";
  if (sfia === 4) return "M3";
  return "M4";
}

/**
 * Valida a grade. A IA devolve, para cada comportamento, a lista de pesos na
 * ordem dos degraus (resposta curta: o Gemini gratuito é lento). O nível
 * esperado vem do nível SFIA do degrau, pela régua única.
 */
export function validarGrade(
  bruto: unknown,
  degraus: { nome: string; sfia_nivel: number }[],
  codigosPedidos: string[] = COMPORTAMENTOS_SFIA.map((c) => c.codigo),
): Validacao<CelulaGerada[]> {
  const erros: string[] = [];
  const itens = ((bruto ?? {}) as { comportamentos?: { codigo?: string; pesos?: unknown[] }[] }).comportamentos ?? [];
  const porCodigo = new Map(itens.filter((i) => i?.codigo).map((i) => [i.codigo!, i.pesos ?? []]));
  const celulas: CelulaGerada[] = [];
  for (const codigo of codigosPedidos) {
    const pesos = porCodigo.get(codigo);
    if (!pesos || pesos.length !== degraus.length || !pesos.every(ehPeso)) {
      erros.push(`${codigo}: precisa de ${degraus.length} pesos de 1 a 4`);
      continue;
    }
    degraus.forEach((d, i) =>
      celulas.push({ degrau: d.nome, codigo, peso: pesos[i] as 1 | 2 | 3 | 4, nivel_esperado: nivelDoSfia(d.sfia_nivel), justificativa: "" })
    );
  }
  if (erros.length) return { ok: false, erros };
  return { ok: true, valor: celulas, avisos: [] };
}

/** Degraus e grade juntos (para conferir uma escada inteira). */
export function validarEscadaGerada(
  bruto: unknown,
  cargosRh: { nome: string; nivel_ordem: number }[],
  contexto: ContextoFontes,
): Validacao<EscadaGerada> {
  const d = validarDegraus(bruto, cargosRh, contexto);
  if (!d.ok) return d;
  const g = validarGrade(bruto, d.valor.degraus);
  if (!g.ok) return g;
  return { ok: true, valor: { ...d.valor, grade: g.valor }, avisos: d.avisos };
}

/** Régua dos comportamentos: um texto por nível, para a escada inteira (ou só para os códigos pedidos). */
export function validarReguaComportamentos(
  bruto: unknown,
  codigos: string[] = COMPORTAMENTOS_SFIA.map((c) => c.codigo),
): Validacao<{ codigo: string; rubrica: Rubrica }[]> {
  const itens = ((bruto ?? {}) as { comportamentos?: { codigo: string; rubrica: unknown }[] }).comportamentos ?? [];
  const porCodigo = new Map(itens.filter((i) => rubricaCompleta(i?.rubrica)).map((i) => [i.codigo, limparRubrica(i.rubrica as Rubrica)]));
  const faltando = codigos.filter((c) => !porCodigo.has(c));
  if (faltando.length) return { ok: false, erros: [`régua incompleta para ${faltando.join(", ")}`] };
  return { ok: true, valor: codigos.map((codigo) => ({ codigo, rubrica: porCodigo.get(codigo)! })), avisos: [] };
}

// ---------- Perfil técnico ----------

export interface CompetenciaDoPerfil {
  nome: string;
  especializacao: string;
  descricao: string;
  peso: 1 | 2 | 3 | 4;
  justificativa_peso: string;
  fontes: Fonte[];
  /** Null quando a rubrica vem numa etapa separada (geração em duas etapas). */
  rubrica: Rubrica | null;
}

/**
 * Valida o perfil técnico de uma categoria: competências concretas, com fonte
 * e, se `comRubrica`, a régua completa.
 */
export function validarPerfilGerado(
  bruto: unknown,
  contexto: ContextoFontes,
  { comRubrica = true }: { comRubrica?: boolean } = {},
): Validacao<{ resumo: string; competencias: CompetenciaDoPerfil[] }> {
  const b = (bruto ?? {}) as { resumo?: string; competencias?: Partial<CompetenciaDoPerfil>[] };
  const avisos: string[] = [];
  const vistas = new Set<string>();
  const competencias: CompetenciaDoPerfil[] = [];

  for (const c of (b.competencias ?? []).slice(0, 16)) {
    const nome = (c?.nome ?? "").trim();
    const especializacao = (c?.especializacao ?? "").trim();
    if (!nome || !especializacao || vistas.has(normalizar(nome))) continue;
    if (!ehPeso(c.peso) || (comRubrica && !rubricaCompleta(c.rubrica))) {
      avisos.push(`${nome} descartada: ${comRubrica ? "peso de 1 a 4 e os quatro níveis da rubrica" : "peso de 1 a 4"}`);
      continue;
    }
    const { validas } = filtrarFontes(c.fontes ?? [], contexto);
    if (validas.length === 0) {
      avisos.push(`${nome} descartada: nenhuma fonte válida`);
      continue;
    }
    vistas.add(normalizar(nome));
    competencias.push({
      nome,
      especializacao,
      descricao: (c.descricao ?? "").trim(),
      peso: c.peso,
      justificativa_peso: (c.justificativa_peso ?? "").trim(),
      fontes: validas,
      rubrica: comRubrica && rubricaCompleta(c.rubrica) ? limparRubrica(c.rubrica) : null,
    });
  }

  if (competencias.length === 0) return { ok: false, erros: ["nenhuma competência com fonte válida", ...avisos] };
  return { ok: true, valor: { resumo: (b.resumo ?? "").trim(), competencias }, avisos };
}

/** Rubricas pedidas numa etapa separada, por nome da competência; só entram as completas. */
export function validarRubricasPorNome(bruto: unknown, nomes: string[]): Validacao<Map<string, Rubrica>> {
  const itens = ((bruto ?? {}) as { itens?: { nome: string; rubrica: unknown }[] }).itens ?? [];
  const pedidos = new Map(nomes.map((n) => [normalizar(n), n]));
  const rubricas = new Map<string, Rubrica>();
  for (const i of itens) {
    const nome = pedidos.get(normalizar(i?.nome ?? ""));
    if (nome && rubricaCompleta(i.rubrica)) rubricas.set(nome, limparRubrica(i.rubrica));
  }
  const faltando = nomes.filter((n) => !rubricas.has(n));
  if (faltando.length) return { ok: false, erros: [`rubrica incompleta para ${faltando.join(", ")}`] };
  return { ok: true, valor: rubricas, avisos: [] };
}

// ---------- Esquemas da saída estruturada ----------

const ESQUEMA_RUBRICA = {
  type: "object",
  properties: { M1: { type: "string" }, M2: { type: "string" }, M3: { type: "string" }, M4: { type: "string" } },
  required: ["M1", "M2", "M3", "M4"],
  additionalProperties: false,
} as const;

export const ESQUEMA_DEGRAUS = {
  type: "object",
  properties: {
    resumo: { type: "string" },
    degraus: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nome: { type: "string" },
          descricao: { type: "string" },
          sfia_nivel: { type: "integer", minimum: 1, maximum: 7 },
          nivel_tecnico_esperado: { type: "string", enum: [...NIVEIS_M] },
          justificativa: { type: "string" },
          fontes: { type: "array", items: ESQUEMA_FONTE },
        },
        required: ["nome", "descricao", "sfia_nivel", "nivel_tecnico_esperado", "justificativa", "fontes"],
        additionalProperties: false,
      },
    },
  },
  required: ["resumo", "degraus"],
  additionalProperties: false,
} as const;

/** Grade compacta: por comportamento, os pesos na ordem dos degraus (60 objetos deixavam a IA lenta demais). */
export const ESQUEMA_GRADE = {
  type: "object",
  properties: {
    comportamentos: {
      type: "array",
      items: {
        type: "object",
        properties: {
          codigo: { type: "string", enum: COMPORTAMENTOS_SFIA.map((c) => c.codigo) },
          pesos: { type: "array", items: { type: "integer", enum: [1, 2, 3, 4] } },
        },
        required: ["codigo", "pesos"],
        additionalProperties: false,
      },
    },
  },
  required: ["comportamentos"],
  additionalProperties: false,
} as const;

export const ESQUEMA_REGUA = {
  type: "object",
  properties: {
    comportamentos: {
      type: "array",
      items: {
        type: "object",
        properties: { codigo: { type: "string", enum: COMPORTAMENTOS_SFIA.map((c) => c.codigo) }, rubrica: ESQUEMA_RUBRICA },
        required: ["codigo", "rubrica"],
        additionalProperties: false,
      },
    },
  },
  required: ["comportamentos"],
  additionalProperties: false,
} as const;

export const ESQUEMA_PERFIL = {
  type: "object",
  properties: {
    resumo: { type: "string" },
    competencias: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nome: { type: "string" },
          especializacao: { type: "string" },
          descricao: { type: "string" },
          peso: { type: "integer", enum: [1, 2, 3, 4] },
          justificativa_peso: { type: "string" },
          fontes: { type: "array", items: ESQUEMA_FONTE },
          rubrica: ESQUEMA_RUBRICA,
        },
        required: ["nome", "especializacao", "descricao", "peso", "justificativa_peso", "fontes", "rubrica"],
        additionalProperties: false,
      },
    },
  },
  required: ["resumo", "competencias"],
  additionalProperties: false,
} as const;

/** Perfil sem rubrica: primeira etapa da geração em duas etapas. */
export const ESQUEMA_PERFIL_COMPETENCIAS = {
  type: "object",
  properties: {
    resumo: { type: "string" },
    competencias: {
      type: "array",
      items: {
        type: "object",
        properties: Object.fromEntries(
          Object.entries(ESQUEMA_PERFIL.properties.competencias.items.properties).filter(([k]) => k !== "rubrica"),
        ),
        required: ["nome", "especializacao", "descricao", "peso", "justificativa_peso", "fontes"],
        additionalProperties: false,
      },
    },
  },
  required: ["resumo", "competencias"],
  additionalProperties: false,
};

/** Rubricas de várias competências, pelo nome. */
export const ESQUEMA_RUBRICAS = {
  type: "object",
  properties: {
    itens: {
      type: "array",
      items: {
        type: "object",
        properties: { nome: { type: "string" }, rubrica: ESQUEMA_RUBRICA },
        required: ["nome", "rubrica"],
        additionalProperties: false,
      },
    },
  },
  required: ["itens"],
  additionalProperties: false,
} as const;
