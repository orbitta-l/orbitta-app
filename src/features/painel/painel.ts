// Montagem dos dados do painel do líder (RF22), em funções puras. As leituras
// passam pelo RLS, que aplica pode_ver() (a matriz de visibilidade do PRD).

export type Nivel = "M1" | "M2" | "M3" | "M4";
export type NivelGeral = Nivel | "em_formacao";

export interface SituacaoPrimeiraAvaliacao {
  autoavaliacao: boolean;
  comportamental: boolean;
  concluida: boolean;
}

export function situacoesDaPrimeiraAvaliacao(
  pessoas: string[],
  autoavaliacoes: { pessoa_id: string; status: string }[],
  comportamentais: { pessoa_id: string; status: string }[],
): Map<string, SituacaoPrimeiraAvaliacao> {
  const feitas = (lista: { pessoa_id: string; status: string }[]) =>
    new Set(lista.filter((l) => l.status === "concluida").map((l) => l.pessoa_id));
  const autos = feitas(autoavaliacoes);
  const comps = feitas(comportamentais);
  return new Map(
    pessoas.map((id) => {
      const s = { autoavaliacao: autos.has(id), comportamental: comps.has(id) };
      return [id, { ...s, concluida: s.autoavaliacao && s.comportamental }];
    }),
  );
}

/** O cálculo de maturidade mais recente de cada pessoa. */
export function ultimaPorPessoa<T extends { pessoa_id: string; calculado_em: string }>(linhas: T[]): Map<string, T> {
  const mapa = new Map<string, T>();
  for (const l of linhas) {
    const atual = mapa.get(l.pessoa_id);
    if (!atual || l.calculado_em > atual.calculado_em) mapa.set(l.pessoa_id, l);
  }
  return mapa;
}

export interface CompetenciaCalculada {
  competenciaId: string;
  tipo: "tecnica" | "comportamental";
  situacao: "nao_observada" | "em_formacao" | "demonstrada";
  nivel: Nivel | null;
  evidencias: string[];
}

// Régua de força das evidências (ADR 0008), a mesma do cálculo de maturidade:
// soma 3 demonstra; 3, 6, 12 e 20 alcançam M1 a M4. A autoavaliação não conta.
const FORCA_QUE_COMPROVA = 3;
const PONTOS_POR_NIVEL: [Nivel, number][] = [["M4", 20], ["M3", 12], ["M2", 6], ["M1", 3]];
const NIVEIS: Nivel[] = ["M1", "M2", "M3", "M4"];

function maiorNivel(a: Nivel | null, b: Nivel | null): Nivel | null {
  if (!a) return b;
  if (!b) return a;
  return NIVEIS.indexOf(a) >= NIVEIS.indexOf(b) ? a : b;
}

/** Nível pelas evidências de trabalho: o maior nível explícito ou o do volume de força. */
function nivelPorEvidencias(evidencias: { tipo: string; forca: number; nivel: Nivel | null }[]): Nivel | null {
  const contam = evidencias.filter((e) => e.tipo !== "autoavaliacao");
  const pontos = contam.reduce((soma, e) => soma + e.forca, 0);
  if (pontos < FORCA_QUE_COMPROVA) return null;
  const explicito = contam.reduce<Nivel | null>((m, e) => maiorNivel(m, e.nivel), null);
  return maiorNivel(explicito, PONTOS_POR_NIVEL.find(([, minimo]) => pontos >= minimo)?.[0] ?? null);
}

/** Nível em número para os eixos dos gráficos: nada = 0, M1 a M4 = 1 a 4. */
export function nivelEmNumero(nivel: Nivel | null): number {
  return nivel ? NIVEIS.indexOf(nivel) + 1 : 0;
}

export interface InfoCompetencia {
  nome: string;
  tipo: "tecnica" | "comportamental";
  categoria: string | null;
  especializacao: string | null;
}

const porNome = (a: string, b: string) => a.localeCompare(b, "pt-BR");
const porCategoriaENome = (a: InfoCompetencia, b: InfoCompetencia) =>
  porNome(a.categoria ?? "Outras", b.categoria ?? "Outras") || porNome(a.nome, b.nome);

export interface EvidenciaDoMapa {
  pessoa_id: string;
  competencia_id: string;
  tipo: string;
  forca: number;
  nivel: Nivel | null;
}

export interface ItemDoMapa extends InfoCompetencia {
  competenciaId: string;
  /** Pessoas que declararam um nível na autoavaliação técnica. */
  declararam: number;
  /** Pessoas com evidência de trabalho (cards, etapas, avaliação do líder) que soma força 3 ou mais. */
  comprovaram: number;
}

/**
 * Competências do time em duas camadas: o que foi declarado na autoavaliação
 * técnica e o que foi comprovado por evidência de trabalho. A autoavaliação
 * nunca comprova (regra 10.3). Conta pessoas, nunca médias. Só entram as
 * competências do mapa recebido e com alguma pessoa; ordem: categoria e nome.
 */
export function mapaDeHabilidades(evidencias: EvidenciaDoMapa[], competencias: Map<string, InfoCompetencia>): ItemDoMapa[] {
  const declararam = new Map<string, Set<string>>();
  const forca = new Map<string, Map<string, number>>();
  for (const e of evidencias) {
    if (!competencias.has(e.competencia_id)) continue;
    if (e.tipo === "autoavaliacao") {
      if (!e.nivel) continue;
      if (!declararam.has(e.competencia_id)) declararam.set(e.competencia_id, new Set());
      declararam.get(e.competencia_id)!.add(e.pessoa_id);
    } else {
      if (!forca.has(e.competencia_id)) forca.set(e.competencia_id, new Map());
      const porPessoa = forca.get(e.competencia_id)!;
      porPessoa.set(e.pessoa_id, (porPessoa.get(e.pessoa_id) ?? 0) + e.forca);
    }
  }
  const itens: ItemDoMapa[] = [];
  for (const [competenciaId, info] of competencias) {
    const n = declararam.get(competenciaId)?.size ?? 0;
    const comprovaram = [...(forca.get(competenciaId)?.values() ?? [])].filter((f) => f >= FORCA_QUE_COMPROVA).length;
    if (n || comprovaram) itens.push({ competenciaId, ...info, declararam: n, comprovaram });
  }
  return itens.sort(porCategoriaENome);
}

export type TipoFiltro = "tecnica" | "comportamental" | "todas";

export interface FiltroDeCompetencias {
  tipo?: TipoFiltro;
  categoria?: string | null;
  especializacao?: string | null;
  /** Competências escolhidas uma a uma; vazio ou null = todas. */
  competencias?: Set<string> | null;
}

type Filtravel = { competenciaId: string; tipo: "tecnica" | "comportamental"; categoria: string | null; especializacao: string | null };

/** Aplica os filtros de tipo, categoria, especialização e competência, mantendo a ordem. */
export function filtrarCompetencias<T extends Filtravel>(itens: T[], f: FiltroDeCompetencias): T[] {
  return itens.filter(
    (i) =>
      (!f.tipo || f.tipo === "todas" || i.tipo === f.tipo) &&
      (!f.categoria || i.categoria === f.categoria) &&
      (!f.especializacao || i.especializacao === f.especializacao) &&
      (!f.competencias?.size || f.competencias.has(i.competenciaId)),
  );
}

/** Categorias do tipo escolhido e especializações da categoria escolhida, sem repetição e em ordem. */
export function opcoesDeFiltro(itens: Filtravel[], f: FiltroDeCompetencias): { categorias: string[]; especializacoes: string[] } {
  const doTipo = filtrarCompetencias(itens, { tipo: f.tipo });
  const unicos = (lista: (string | null)[]) => [...new Set(lista.filter((x): x is string => !!x))].sort(porNome);
  return {
    categorias: unicos(doTipo.map((i) => i.categoria)),
    especializacoes: f.categoria ? unicos(doTipo.filter((i) => i.categoria === f.categoria).map((i) => i.especializacao)) : [],
  };
}

export const ORDEM_NIVEIS: NivelGeral[] = ["em_formacao", "M1", "M2", "M3", "M4"];

/** Pessoas por nível (em formação, M1 a M4) na visão geral, técnica ou comportamental. */
export function distribuicaoDeNiveis(
  maturidades: Iterable<{ nivel: NivelGeral; nivel_tecnico: NivelGeral; nivel_comportamental: NivelGeral }>,
  visao: "geral" | "tecnico" | "comportamental",
): { nivel: NivelGeral; pessoas: number }[] {
  const campo = visao === "geral" ? "nivel" : visao === "tecnico" ? "nivel_tecnico" : "nivel_comportamental";
  const contagem = new Map<NivelGeral, number>(ORDEM_NIVEIS.map((n) => [n, 0]));
  for (const m of maturidades) contagem.set(m[campo], (contagem.get(m[campo]) ?? 0) + 1);
  return ORDEM_NIVEIS.map((nivel) => ({ nivel, pessoas: contagem.get(nivel) ?? 0 }));
}

export interface CompetenciaDaPessoa extends InfoCompetencia {
  competenciaId: string;
  doCargo: boolean;
  situacao: "nao_observada" | "em_formacao" | "demonstrada";
  /** Nível comprovado por trabalho e pela avaliação do líder; null se ainda não. */
  comprovado: Nivel | null;
  /** Nível declarado na autoavaliação técnica; null se não declarou. */
  declarado: Nivel | null;
  evidencias: string[];
}

/**
 * Competências de uma pessoa para a ficha: as do modelo do cargo (com o
 * cálculo de maturidade) e as de fora do cargo que têm evidência ou
 * declaração (com a mesma régua de força). Ordem: categoria e nome.
 */
export function competenciasDaPessoa(
  doModelo: CompetenciaCalculada[],
  evidencias: { id: string; competencia_id: string | null; tipo: string; forca: number; nivel: Nivel | null }[],
  info: Map<string, InfoCompetencia>,
): CompetenciaDaPessoa[] {
  const porCompetencia = new Map<string, typeof evidencias>();
  for (const e of evidencias) {
    if (!e.competencia_id) continue;
    porCompetencia.set(e.competencia_id, [...(porCompetencia.get(e.competencia_id) ?? []), e]);
  }
  const declarado = (id: string) => porCompetencia.get(id)?.find((e) => e.tipo === "autoavaliacao" && e.nivel)?.nivel ?? null;
  const ids = (id: string) => (porCompetencia.get(id) ?? []).map((e) => e.id);

  const resultado: CompetenciaDaPessoa[] = [];
  const noModelo = new Set<string>();
  for (const c of doModelo) {
    const dados = info.get(c.competenciaId);
    if (!dados) continue;
    noModelo.add(c.competenciaId);
    resultado.push({
      competenciaId: c.competenciaId,
      ...dados,
      doCargo: true,
      situacao: c.situacao,
      comprovado: c.situacao === "demonstrada" ? c.nivel : null,
      declarado: declarado(c.competenciaId),
      evidencias: ids(c.competenciaId),
    });
  }
  for (const [id, lista] of porCompetencia) {
    const dados = info.get(id);
    if (noModelo.has(id) || !dados) continue;
    const comprovado = nivelPorEvidencias(lista);
    const temTrabalho = lista.some((e) => e.tipo !== "autoavaliacao");
    if (!comprovado && !temTrabalho && !declarado(id)) continue;
    resultado.push({
      competenciaId: id,
      ...dados,
      doCargo: false,
      situacao: comprovado ? "demonstrada" : temTrabalho ? "em_formacao" : "nao_observada",
      comprovado,
      declarado: declarado(id),
      evidencias: ids(id),
    });
  }
  return resultado.sort(porCategoriaENome);
}

export const ROTULO_IMPEDIMENTO: Record<string, string> = {
  rede_infraestrutura: "Rede ou infraestrutura",
  acesso_permissao: "Acesso ou permissão",
  ambiente_fora_do_ar: "Ambiente ou ferramenta fora do ar",
  dependencia_outro_time: "Dependência de outro time",
  cliente_fornecedor: "Cliente ou fornecedor",
  outro: "Outro",
};

/** Barreiras (impedimentos externos no banco) por categoria (RF15); "nenhum" não conta. Em ordem alfabética do rótulo. */
const DIA_MS = 86_400_000;

interface RegistroComBarreira {
  impedimento: string | null;
  /** Categoria do último período de barreira; fica depois que ela volta para "nenhuma". */
  impedimento_registrado?: string | null;
  impedimento_desde?: string | null;
  impedimento_ate?: string | null;
}

/**
 * Barreiras por categoria (RF15): cards que tiveram a barreira, abertas ou já
 * resolvidas, e os dias travados somados (da marcação até voltar para
 * "nenhuma" ou o card ser concluído; aberta conta até agora).
 */
export function impedimentosPorCategoria(registros: RegistroComBarreira[], agora = new Date()) {
  const contagem = new Map<string, { cards: number; ms: number }>();
  for (const r of registros) {
    const categoria = r.impedimento_registrado ?? (r.impedimento && r.impedimento !== "nenhum" ? r.impedimento : null);
    if (!categoria) continue;
    const atual = contagem.get(categoria) ?? { cards: 0, ms: 0 };
    const fim = r.impedimento_ate ? new Date(r.impedimento_ate).getTime() : agora.getTime();
    const ms = r.impedimento_desde ? Math.max(0, fim - new Date(r.impedimento_desde).getTime()) : 0;
    contagem.set(categoria, { cards: atual.cards + 1, ms: atual.ms + ms });
  }
  return [...contagem]
    .map(([categoria, { cards, ms }]) => ({
      categoria,
      rotulo: ROTULO_IMPEDIMENTO[categoria] ?? categoria,
      cards,
      dias: Math.round((ms / DIA_MS) * 10) / 10,
    }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}

/**
 * Lembrete do líder: por liderado, quantos cards concluídos ainda estão sem
 * registro. Só contagem, nunca nota.
 */
export function concluidosSemRegistro(
  cards: { id: string; responsavel_id: string | null; status: string }[],
  registros: { card_id: string; pessoa_id: string }[],
): Map<string, number> {
  const registrados = new Set(registros.map((r) => `${r.card_id}\u0000${r.pessoa_id}`));
  const contagem = new Map<string, number>();
  for (const c of cards) {
    if (c.status !== "concluido" || !c.responsavel_id) continue;
    if (registrados.has(`${c.id}\u0000${c.responsavel_id}`)) continue;
    contagem.set(c.responsavel_id, (contagem.get(c.responsavel_id) ?? 0) + 1);
  }
  return contagem;
}

export const ROTULO_NIVEL: Record<NivelGeral, string> = {
  em_formacao: "Em formação",
  M1: "M1",
  M2: "M2",
  M3: "M3",
  M4: "M4",
};

/** Posição do nível num eixo de 0 (em formação) a 4 (M4), para a matriz. */
export function posicaoDoNivel(nivel: NivelGeral): number {
  return nivel === "em_formacao" ? 0 : Number(nivel.slice(1));
}

export type Quadrante = "M1" | "M2" | "M3" | "M4";

export interface PontoDaMatriz {
  id_liderado: string;
  nome_liderado: string;
  cargo: string;
  /** Nível técnico de 1 a 4 (em formação fica no 1, a base do eixo). */
  eixo_x_tecnico_geral: number;
  /** Nível comportamental de 1 a 4. */
  eixo_y_comportamental: number;
  /** Quadrante da matriz, pela posição: o mesmo desenho do painel antigo. */
  nivel_maturidade: Quadrante;
  /** Posição desenhada: igual aos níveis, afastada um pouco quando duas pessoas caem no mesmo ponto. */
  posicao_x: number;
  posicao_y: number;
}

const CENTRO_DA_MATRIZ = 2.5;
const AFASTAMENTO = 0.14;

function quadrante(tecnico: number, comportamental: number): Quadrante {
  const altoTec = tecnico > CENTRO_DA_MATRIZ;
  const altoComp = comportamental > CENTRO_DA_MATRIZ;
  if (altoTec && altoComp) return "M4";
  if (altoTec) return "M3";
  if (altoComp) return "M2";
  return "M1";
}

const limitar = (v: number) => Math.min(4, Math.max(1, v));

/**
 * Pontos da matriz de maturidade (técnico no eixo vertical, comportamental no
 * horizontal). Só entra quem concluiu a primeira avaliação. Pessoas no mesmo
 * ponto ficam num pequeno círculo em volta dele, sem mudar os níveis mostrados.
 */
export function pontosDaMatriz(
  liderados: { id: string; nome: string; cargo: string | null }[],
  maturidades: Map<string, { nivel_tecnico: string; nivel_comportamental: string }>,
  concluidas: Set<string>,
): PontoDaMatriz[] {
  const base = liderados
    .filter((l) => concluidas.has(l.id) && maturidades.has(l.id))
    .map((l) => {
      const m = maturidades.get(l.id)!;
      const tecnico = Math.max(1, posicaoDoNivel(m.nivel_tecnico as NivelGeral));
      const comportamental = Math.max(1, posicaoDoNivel(m.nivel_comportamental as NivelGeral));
      return {
        id_liderado: l.id,
        nome_liderado: l.nome,
        cargo: l.cargo ?? "Sem cargo",
        eixo_x_tecnico_geral: tecnico,
        eixo_y_comportamental: comportamental,
        nivel_maturidade: quadrante(tecnico, comportamental),
      };
    });

  const grupos = new Map<string, number>();
  for (const p of base) {
    const chave = `${p.eixo_x_tecnico_geral}|${p.eixo_y_comportamental}`;
    grupos.set(chave, (grupos.get(chave) ?? 0) + 1);
  }
  const vistos = new Map<string, number>();
  return base.map((p) => {
    const chave = `${p.eixo_x_tecnico_geral}|${p.eixo_y_comportamental}`;
    const total = grupos.get(chave)!;
    const k = vistos.get(chave) ?? 0;
    vistos.set(chave, k + 1);
    if (total === 1) return { ...p, posicao_x: p.eixo_y_comportamental, posicao_y: p.eixo_x_tecnico_geral };
    const angulo = (2 * Math.PI * k) / total;
    return {
      ...p,
      posicao_x: limitar(p.eixo_y_comportamental + AFASTAMENTO * Math.cos(angulo)),
      posicao_y: limitar(p.eixo_x_tecnico_geral + AFASTAMENTO * Math.sin(angulo)),
    };
  });
}
