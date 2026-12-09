// Cálculos dos gráficos do Início do liderado. Só conquistas e evolução: nada
// de nível nem porcentagem (regra 11). A dificuldade aparece só para a própria
// pessoa ver o quanto ficou mais à vontade; ela nunca baixa nível (ADR 0002).

import type { Evidencia, RegistroDoQuadro } from "./api";

export interface EvidenciaDoLiderado extends Evidencia {
  competencias: {
    nome: string;
    especializacoes: { nome: string } | null;
  } | null;
}

export interface EtapaResumo {
  tecnologia: string;
  status: string;
  comprovada_em: string | null;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const chaveDoMes = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const doTrabalho = (e: Evidencia) => e.tipo !== "autoavaliacao";

function inicioDoPeriodo(meses: number, hoje: Date): Date {
  return new Date(hoje.getFullYear(), hoje.getMonth() - (meses - 1), 1);
}

/** A data cai entre o primeiro dia do mês mais antigo do período e hoje. */
export function dentroDoPeriodo(iso: string, meses: number, hoje: Date): boolean {
  const d = new Date(iso);
  return d >= inicioDoPeriodo(meses, hoje) && d <= hoje;
}

export interface MesDoRitmo {
  chave: string;
  rotulo: string;
  evidencias: number;
  etapas: number;
}

/** Por mês: evidências do trabalho (sem autoavaliação) e etapas comprovadas. */
export function ritmoPorMes(evidencias: Evidencia[], etapas: EtapaResumo[], meses: number, hoje: Date): MesDoRitmo[] {
  const inicio = inicioDoPeriodo(meses, hoje);
  const lista: MesDoRitmo[] = Array.from({ length: meses }, (_, i) => {
    const d = new Date(inicio.getFullYear(), inicio.getMonth() + i, 1);
    return { chave: chaveDoMes(d), rotulo: `${MESES[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`, evidencias: 0, etapas: 0 };
  });
  const porChave = new Map(lista.map((m) => [m.chave, m]));
  for (const e of evidencias) {
    if (doTrabalho(e)) {
      const mes = porChave.get(chaveDoMes(new Date(e.criado_em)));
      if (mes) mes.evidencias++;
    }
  }
  for (const e of etapas) {
    if (e.status === "comprovada" && e.comprovada_em) {
      const mes = porChave.get(chaveDoMes(new Date(e.comprovada_em)));
      if (mes) mes.etapas++;
    }
  }
  return lista;
}

export interface PontoDeDificuldade {
  data: string;
  rotulo: string;
  dificuldade: number;
  chave: string;
  url: string | null;
}

export interface SerieDeDificuldade {
  tecnologia: string;
  pontos: PontoDeDificuldade[];
}

const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

/** Cada tecnologia com 2 ou mais registros com dificuldade, em ordem de data. */
export function dificuldadePorTecnologia(registros: RegistroDoQuadro[]): SerieDeDificuldade[] {
  const grupos = new Map<string, SerieDeDificuldade>();
  const ordenados = [...registros]
    .filter((r) => r.dificuldade !== null)
    .sort((a, b) => new Date(a.criado_em).getTime() - new Date(b.criado_em).getTime());
  for (const r of ordenados) {
    for (const t of r.tecnologias) {
      const chave = normal(t);
      const grupo = grupos.get(chave) ?? { tecnologia: t, pontos: [] };
      grupo.pontos.push({
        data: r.criado_em,
        rotulo: new Date(r.criado_em).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }),
        dificuldade: r.dificuldade!,
        chave: r.card?.chave ?? "card",
        url: r.card?.url ?? null,
      });
      grupos.set(chave, grupo);
    }
  }
  return [...grupos.values()]
    .filter((g) => g.pontos.length >= 2)
    .sort((a, b) => a.tecnologia.localeCompare(b.tecnologia, "pt-BR"));
}

export interface CompetenciaQueBrilha {
  nome: string;
  evidencias: EvidenciaDoLiderado[];
}

export interface AreaQueBrilha {
  area: string;
  total: number;
  competencias: CompetenciaQueBrilha[];
}

const OUTRAS = "Outras";

/**
 * Evidências do trabalho por especialização (Backend, Qualidade...). A categoria
 * fica de fora: uma categoria guarda-chuva como "Engenharia de Software" não diz
 * onde a pessoa brilha. Tecnologias sem competência ligada ficam em "Outras".
 */
export function brilhoPorEspecializacao(evidencias: EvidenciaDoLiderado[]): AreaQueBrilha[] {
  const areas = new Map<string, Map<string, EvidenciaDoLiderado[]>>();
  for (const e of evidencias) {
    if (!doTrabalho(e)) continue;
    const nome = e.competencias?.nome ?? e.tecnologia;
    if (!nome) continue;
    const area = e.competencias?.especializacoes?.nome ?? OUTRAS;
    const comps = areas.get(area) ?? new Map<string, EvidenciaDoLiderado[]>();
    comps.set(nome, [...(comps.get(nome) ?? []), e]);
    areas.set(area, comps);
  }
  return [...areas.entries()]
    .map(([area, comps]) => ({
      area,
      total: [...comps.values()].reduce((s, l) => s + l.length, 0),
      competencias: [...comps.entries()]
        .map(([nome, lista]) => ({ nome, evidencias: lista }))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    }))
    .sort((a, b) => (a.area === OUTRAS ? 1 : b.area === OUTRAS ? -1 : a.area.localeCompare(b.area, "pt-BR")));
}
