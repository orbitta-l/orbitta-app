import { describe, expect, it } from "vitest";
import { janelaDaTrilha, ordemDaTrilha, pontosNaCurva } from "./trilhaEspacial";

const etapa = (id: string, extra: Partial<Parameters<typeof ordemDaTrilha>[0][number]>) => ({
  id,
  tecnologia: id,
  status: "ativa",
  passo: "entender",
  prioridade: 1,
  comprovada_em: null,
  criado_em: "2026-09-01T10:00:00-03:00",
  ...extra,
});

describe("ordemDaTrilha", () => {
  it("comprovadas por data, depois as abertas por prioridade; a primeira aberta é a atual", () => {
    const ordem = ordemDaTrilha([
      etapa("OpenAPI", { prioridade: 2, passo: "praticar" }),
      etapa("Node.js", { status: "comprovada", comprovada_em: "2026-11-20T10:00:00-03:00" }),
      etapa("JWT", { prioridade: 1, passo: "praticar" }),
      etapa("Git", { status: "comprovada", comprovada_em: "2026-10-02T10:00:00-03:00" }),
    ]);
    expect(ordem.map((e) => [e.tecnologia, e.estado])).toEqual([
      ["Git", "comprovada"],
      ["Node.js", "comprovada"],
      ["JWT", "atual"],
      ["OpenAPI", "proxima"],
    ]);
    expect(ordem[2].rotuloDoPasso).toBe("Praticar");
  });

  it("etapa pausada vai para o fim e nunca é a atual", () => {
    const ordem = ordemDaTrilha([etapa("Docker", { status: "pausada", prioridade: 0 }), etapa("SQL", { prioridade: 3 })]);
    expect(ordem.map((e) => [e.tecnologia, e.estado])).toEqual([
      ["SQL", "atual"],
      ["Docker", "proxima"],
    ]);
  });

  it("com tudo comprovado, não há atual", () => {
    const ordem = ordemDaTrilha([etapa("Git", { status: "comprovada", comprovada_em: "2026-10-02T10:00:00-03:00" })]);
    expect(ordem.some((e) => e.estado === "atual")).toBe(false);
  });
});

describe("pontosNaCurva", () => {
  it("espalha n pontos por igual, da esquerda para a direita, dentro do quadro 1000x220", () => {
    const pontos = pontosNaCurva(4);
    expect(pontos).toHaveLength(4);
    const xs = pontos.map((p) => p.x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    const passos = xs.slice(1).map((x, i) => x - xs[i]);
    for (const d of passos) expect(Math.abs(d - passos[0])).toBeLessThan(1);
    for (const p of pontos) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(1000);
      expect(p.y).toBeGreaterThan(20);
      expect(p.y).toBeLessThan(200);
    }
  });

  it("sem etapas, nenhum ponto", () => {
    expect(pontosNaCurva(0)).toEqual([]);
  });
});

describe("janelaDaTrilha", () => {
  const planetas = Array.from({ length: 12 }, (_, i) => ({
    id: String(i),
    tecnologia: "T" + i,
    estado: (i < 8 ? "comprovada" : i === 8 ? "atual" : "proxima") as "comprovada" | "atual" | "proxima",
    rotuloDoPasso: "Entender",
  }));

  it("com muitas etapas, mostra no máximo 7, com a atual e as 3 anteriores", () => {
    const { visiveis, antes, depois } = janelaDaTrilha(planetas, 7);
    expect(visiveis.map((p) => p.id)).toEqual(["5", "6", "7", "8", "9", "10", "11"]);
    expect([antes, depois]).toEqual([5, 0]);
  });

  it("com poucas, mostra todas", () => {
    expect(janelaDaTrilha(planetas.slice(0, 4), 7)).toEqual({ visiveis: planetas.slice(0, 4), antes: 0, depois: 0 });
  });
});
