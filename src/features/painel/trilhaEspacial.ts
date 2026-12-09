// Regras puras da trilha espacial do Início do liderado: a ordem das etapas no
// caminho (comprovadas por data, depois as abertas por prioridade, com a atual
// marcada) e a geometria da curva no quadro 1000x220 do SVG. Só estados e
// nomes: nada de nível nem porcentagem (regra 11).

import { PASSOS } from "@/features/trilha/api";

export interface EtapaDaTrilha {
  id: string;
  tecnologia: string;
  status: string;
  passo: string;
  prioridade: number;
  comprovada_em: string | null;
  criado_em: string;
}

export type EstadoNaTrilha = "comprovada" | "atual" | "proxima";

export interface PlanetaDaTrilha {
  id: string;
  tecnologia: string;
  estado: EstadoNaTrilha;
  /** Rótulo do passo em que a etapa está (Entender, Praticar...). */
  rotuloDoPasso: string;
}

const rotuloDoPasso = (passo: string) => PASSOS.find((p) => p.id === passo)?.rotulo ?? "Entender";
const tempo = (d: string | null) => (d ? new Date(d).getTime() : 0);

export function ordemDaTrilha(etapas: EtapaDaTrilha[]): PlanetaDaTrilha[] {
  const comprovadas = etapas.filter((e) => e.status === "comprovada").sort((a, b) => tempo(a.comprovada_em) - tempo(b.comprovada_em));
  const abertas = etapas
    .filter((e) => e.status !== "comprovada")
    .sort(
      (a, b) =>
        Number(a.status === "pausada") - Number(b.status === "pausada") || a.prioridade - b.prioridade || tempo(a.criado_em) - tempo(b.criado_em),
    );
  const atual = abertas.find((e) => e.status !== "pausada");
  return [
    ...comprovadas.map((e) => ({ id: e.id, tecnologia: e.tecnologia, estado: "comprovada" as const, rotuloDoPasso: rotuloDoPasso(e.passo) })),
    ...abertas.map((e) => ({
      id: e.id,
      tecnologia: e.tecnologia,
      estado: e === atual ? ("atual" as const) : ("proxima" as const),
      rotuloDoPasso: rotuloDoPasso(e.passo),
    })),
  ];
}

/**
 * Com muitas etapas, os nomes não cabem no caminho: mostra no máximo `maximo`,
 * com a atual e as 3 anteriores (ou as últimas, se tudo estiver comprovado).
 * `antes` e `depois` contam as que ficaram de fora.
 */
export function janelaDaTrilha(planetas: PlanetaDaTrilha[], maximo = 7) {
  if (planetas.length <= maximo) return { visiveis: planetas, antes: 0, depois: 0 };
  const atual = planetas.findIndex((p) => p.estado === "atual");
  const foco = atual >= 0 ? atual : planetas.length - 1;
  const inicio = Math.max(0, Math.min(foco - 3, planetas.length - maximo));
  return { visiveis: planetas.slice(inicio, inicio + maximo), antes: inicio, depois: planetas.length - inicio - maximo };
}

export interface Ponto {
  x: number;
  y: number;
}

/** Onde fica a estrela do liderado, no começo do caminho. */
export const INICIO_DA_TRILHA: Ponto = { x: 70, y: 168 };

/**
 * n pontos com o mesmo espaço entre si, subindo da esquerda para a direita em
 * ondas leves (a trilha vai em direção às estrelas).
 */
export function pontosNaCurva(n: number): Ponto[] {
  if (n <= 0) return [];
  const passo = 820 / n;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    return { x: Math.round(170 + passo * (i + 0.5)), y: Math.round(150 - 80 * t + 26 * Math.sin(t * Math.PI * 3)) };
  });
}

/**
 * Trechos de curva suave (Catmull-Rom em Bézier) entre pontos seguidos: o
 * trecho i liga o ponto i ao i+1. Juntar trechos dá o percorrido e o que falta
 * sem quebrar a curva no meio.
 */
export function trechosDaCurva(pontos: Ponto[]): string[] {
  const r = (v: number) => Math.round(v * 10) / 10;
  return pontos.slice(0, -1).map((p1, i) => {
    const p0 = pontos[i - 1] ?? p1;
    const p2 = pontos[i + 1];
    const p3 = pontos[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    return `C ${r(c1.x)} ${r(c1.y)} ${r(c2.x)} ${r(c2.y)} ${p2.x} ${p2.y}`;
  });
}

/** Caminho SVG do ponto `de` ao ponto `ate` (índices na lista de pontos). */
export function caminhoEntre(pontos: Ponto[], trechos: string[], de: number, ate: number): string {
  if (ate <= de || !pontos[de]) return "";
  return `M ${pontos[de].x} ${pontos[de].y} ${trechos.slice(de, ate).join(" ")}`;
}
