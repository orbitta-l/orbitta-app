// Maturidade e prontidão (RF12, regra 10). Cálculo em código, sem IA.
//
// Por competência do modelo aprovado:
// - sem nenhuma evidência: "não observada" (a competência não pesa contra);
// - só autoavaliação (força 1): "em formação"; a autoavaliação nunca sobe nível;
// - soma das forças das demais evidências abaixo de 3: "em formação" (pouca evidência);
// - senão "demonstrada", no maior nível entre o nível dado pelo líder e o
//   nível pelo volume de evidências. Nível só sobe: a dificuldade do card não
//   entra no cálculo e nenhuma evidência nova reduz a soma.
//
// Nível geral (técnico, comportamental e total): o maior nível em que ao menos
// 60% do peso das competências observadas está; abaixo disso, "em formação".
// Prontidão: parte do peso das competências observadas que já está no nível seguinte.

export type Nivel = "M1" | "M2" | "M3" | "M4";
export type NivelGeral = Nivel | "em_formacao";

export type TipoEvidencia =
  | "card"
  | "etapa"
  | "mini_projeto"
  | "certificacao"
  | "curriculo"
  | "autoavaliacao"
  | "ajuda"
  | "avaliacao_comportamental";

/** Força pela origem (regra 10.3): card comprovado > mini projeto ou certificação > currículo e card > autoavaliação. */
export const FORCA: Record<TipoEvidencia, number> = {
  etapa: 4,
  mini_projeto: 3,
  certificacao: 3,
  avaliacao_comportamental: 3,
  card: 2,
  curriculo: 2,
  ajuda: 2,
  autoavaliacao: 1,
};

export interface CompetenciaModelo {
  id: string;
  nome: string;
  tipo: "tecnica" | "comportamental";
  peso: number;
}

export interface EvidenciaEntrada {
  id: string;
  competenciaId: string;
  tipo: TipoEvidencia;
  /** Nível explícito (avaliação do líder ou resposta da autoavaliação). */
  nivel: Nivel | null;
  /** Só informativo: a dificuldade nunca entra no cálculo. */
  dificuldade?: number;
}

export interface ResultadoCompetencia {
  competenciaId: string;
  tipo: "tecnica" | "comportamental";
  peso: number;
  situacao: "nao_observada" | "em_formacao" | "demonstrada";
  nivel: Nivel | null;
  evidencias: string[];
}

export interface ResultadoMaturidade {
  nivel: NivelGeral;
  nivelTecnico: NivelGeral;
  nivelComportamental: NivelGeral;
  prontidaoPct: number;
  porCompetencia: ResultadoCompetencia[];
}

const NIVEIS: Nivel[] = ["M1", "M2", "M3", "M4"];
const MINIMO_DEMONSTRADA = 3;
/** Soma das forças a partir da qual cada nível é alcançado pelo volume de evidências. */
const PONTOS_POR_NIVEL: [Nivel, number][] = [["M4", 20], ["M3", 12], ["M2", 6], ["M1", 3]];
const PARTE_DO_NIVEL = 0.6;

function nivelPorPontos(pontos: number): Nivel | null {
  return PONTOS_POR_NIVEL.find(([, minimo]) => pontos >= minimo)?.[0] ?? null;
}

function maior(a: Nivel | null, b: Nivel | null): Nivel | null {
  if (!a) return b;
  if (!b) return a;
  return NIVEIS.indexOf(a) >= NIVEIS.indexOf(b) ? a : b;
}

function avaliarCompetencia(c: CompetenciaModelo, evidencias: EvidenciaEntrada[]): ResultadoCompetencia {
  const base = { competenciaId: c.id, tipo: c.tipo, peso: c.peso, evidencias: evidencias.map((e) => e.id) };
  if (evidencias.length === 0) return { ...base, situacao: "nao_observada", nivel: null };

  const contam = evidencias.filter((e) => e.tipo !== "autoavaliacao");
  const pontos = contam.reduce((soma, e) => soma + FORCA[e.tipo], 0);
  if (pontos < MINIMO_DEMONSTRADA) return { ...base, situacao: "em_formacao", nivel: null };

  const nivelExplicito = contam.reduce<Nivel | null>((m, e) => maior(m, e.nivel), null);
  return { ...base, situacao: "demonstrada", nivel: maior(nivelExplicito, nivelPorPontos(pontos)) };
}

function nivelDoConjunto(competencias: ResultadoCompetencia[]): { nivel: NivelGeral; prontidaoPct: number } {
  const observadas = competencias.filter((c) => c.situacao !== "nao_observada");
  const pesoTotal = observadas.reduce((s, c) => s + c.peso, 0);
  const parteEm = (alvo: Nivel) =>
    pesoTotal === 0
      ? 0
      : observadas.filter((c) => c.nivel && NIVEIS.indexOf(c.nivel) >= NIVEIS.indexOf(alvo)).reduce((s, c) => s + c.peso, 0) / pesoTotal;

  const alcancado = [...NIVEIS].reverse().find((n) => parteEm(n) >= PARTE_DO_NIVEL) ?? null;
  if (!alcancado) return { nivel: "em_formacao", prontidaoPct: Math.round(parteEm("M1") * 100) };
  const seguinte = NIVEIS[NIVEIS.indexOf(alcancado) + 1];
  return { nivel: alcancado, prontidaoPct: seguinte ? Math.round(parteEm(seguinte) * 100) : 100 };
}

export function calcularMaturidade(modelo: CompetenciaModelo[], evidencias: EvidenciaEntrada[]): ResultadoMaturidade {
  const porCompetencia = modelo.map((c) => avaliarCompetencia(c, evidencias.filter((e) => e.competenciaId === c.id)));
  const geral = nivelDoConjunto(porCompetencia);
  return {
    nivel: geral.nivel,
    prontidaoPct: geral.prontidaoPct,
    nivelTecnico: nivelDoConjunto(porCompetencia.filter((c) => c.tipo === "tecnica")).nivel,
    nivelComportamental: nivelDoConjunto(porCompetencia.filter((c) => c.tipo === "comportamental")).nivel,
    porCompetencia,
  };
}
