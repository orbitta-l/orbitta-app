import { describe, expect, it } from "vitest";
import { brilhoPorEspecializacao, dentroDoPeriodo, dificuldadePorTecnologia, ritmoPorMes, type EvidenciaDoLiderado } from "./graficosDoLiderado";
import type { RegistroDoQuadro } from "./api";

const hoje = new Date("2026-12-09T12:00:00-03:00");

function evidencia(parcial: Partial<EvidenciaDoLiderado>): EvidenciaDoLiderado {
  return {
    id: Math.random().toString(36).slice(2),
    competencia_id: null,
    tecnologia: null,
    tipo: "card",
    forca: 2,
    nivel: null,
    descricao: "Evidência",
    url_origem: null,
    criado_em: "2026-12-01T10:00:00-03:00",
    competencias: null,
    ...parcial,
  };
}

function registro(chave: string, criado: string, tecnologias: string[], dificuldade: number | null): RegistroDoQuadro {
  return {
    id: chave,
    pessoa_id: "p",
    tecnologias,
    dificuldade,
    tema_dificuldade: null,
    card_id: chave,
    impedimento: "nenhum",
    impedimento_outro: null,
    impedimento_registrado: null,
    impedimento_desde: null,
    impedimento_ate: null,
    criado_em: criado,
    atualizado_em: criado,
    card: { chave, url: `https://exemplo.invalid/browse/${chave}`, titulo: null },
  };
}

describe("ritmoPorMes", () => {
  it("conta evidências do trabalho e etapas comprovadas por mês, com meses vazios em zero", () => {
    const meses = ritmoPorMes(
      [
        evidencia({ criado_em: "2026-10-14T10:00:00-03:00" }),
        evidencia({ criado_em: "2026-10-30T10:00:00-03:00" }),
        evidencia({ criado_em: "2026-12-07T10:00:00-03:00", tipo: "avaliacao_comportamental" }),
      ],
      [
        { tecnologia: "Docker", status: "comprovada", comprovada_em: "2026-12-02T10:00:00-03:00" },
        { tecnologia: "Jest", status: "ativa", comprovada_em: null },
      ],
      3,
      hoje,
    );
    expect(meses.map((m) => m.chave)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(meses.map((m) => m.evidencias)).toEqual([2, 0, 1]);
    expect(meses.map((m) => m.etapas)).toEqual([0, 0, 1]);
    expect(meses[0].rotulo).toBe("out/26");
  });

  it("autoavaliação não conta como conquista", () => {
    const meses = ritmoPorMes([evidencia({ tipo: "autoavaliacao" })], [], 1, hoje);
    expect(meses[0].evidencias).toBe(0);
  });
});

describe("dentroDoPeriodo", () => {
  it("aceita do primeiro dia do mês mais antigo até hoje", () => {
    expect(dentroDoPeriodo("2026-10-01T09:00:00-03:00", 3, hoje)).toBe(true);
    expect(dentroDoPeriodo("2026-09-30T09:00:00-03:00", 3, hoje)).toBe(false);
  });
});

describe("dificuldadePorTecnologia", () => {
  it("monta a série de cada tecnologia com 2 ou mais registros, em ordem de data", () => {
    const series = dificuldadePorTecnologia([
      registro("SCRUM-41", "2026-11-26T10:30:00-03:00", ["openapi", "Node.js"], 3),
      registro("SCRUM-32", "2026-09-22T14:00:00-03:00", ["Node.js", "rbac"], 4),
      registro("SCRUM-40", "2026-12-07T17:00:00-03:00", ["React"], 2),
      registro("SCRUM-27", "2026-10-30T11:00:00-03:00", ["node.js"], 3),
    ]);
    expect(series.map((s) => s.tecnologia)).toEqual(["Node.js"]);
    expect(series[0].pontos.map((p) => [p.chave, p.dificuldade])).toEqual([
      ["SCRUM-32", 4],
      ["SCRUM-27", 3],
      ["SCRUM-41", 3],
    ]);
    expect(series[0].pontos[0].url).toBe("https://exemplo.invalid/browse/SCRUM-32");
  });

  it("registro sem dificuldade fica de fora", () => {
    const series = dificuldadePorTecnologia([
      registro("A-1", "2026-11-01T10:00:00-03:00", ["Jest"], 3),
      registro("A-2", "2026-11-02T10:00:00-03:00", ["Jest"], null),
    ]);
    expect(series).toEqual([]);
  });
});

describe("brilhoPorEspecializacao", () => {
  const comp = (nome: string, especializacao: string | null) => ({
    nome,
    especializacoes: especializacao ? { nome: especializacao } : null,
  });

  it("agrupa por especialização em ordem alfabética, sem categoria guarda-chuva, com tecnologias sem competência em Outras", () => {
    const areas = brilhoPorEspecializacao([
      evidencia({ competencia_id: "c1", competencias: comp("Testes funcionais de software", "Qualidade") }),
      evidencia({ competencia_id: "c2", competencias: comp("Programação e desenvolvimento de software", "Práticas de Desenvolvimento") }),
      evidencia({ competencia_id: "c2", competencias: comp("Programação e desenvolvimento de software", "Práticas de Desenvolvimento") }),
      evidencia({ competencia_id: "c3", competencias: comp("APIs REST", "Backend") }),
      evidencia({ tecnologia: "bcrypt" }),
      evidencia({ competencia_id: "c1", competencias: comp("Testes funcionais de software", "Qualidade"), tipo: "autoavaliacao" }),
    ]);
    expect(areas.map((a) => [a.area, a.total])).toEqual([
      ["Backend", 1],
      ["Práticas de Desenvolvimento", 2],
      ["Qualidade", 1],
      ["Outras", 1],
    ]);
    expect(areas.some((a) => a.area === "Engenharia de Software")).toBe(false);
    expect(areas[1].competencias[0].evidencias).toHaveLength(2);
    expect(areas[3].competencias[0].nome).toBe("bcrypt");
  });
});
