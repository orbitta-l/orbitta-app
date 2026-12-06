import { describe, expect, it } from "vitest";
import { agruparPorHierarquia, opcoesDeHierarquia } from "./hierarquia";

function card(nome: string, categoria: string | null, especializacao: string | null) {
  return {
    nome,
    competencias: {
      especializacoes: categoria && especializacao ? { nome: especializacao, categorias: { nome: categoria } } : null,
    },
  };
}

describe("agruparPorHierarquia", () => {
  it("agrupa categoria > especialização > competência, em ordem alfabética, mantendo a ordem dos cards", () => {
    const grupos = agruparPorHierarquia([
      card("Testes", "Engenharia de Software", "Qualidade e Testes"),
      card("APIs", "Desenvolvimento Web", "Backend Web"),
      card("Git", "Engenharia de Software", "Práticas de Desenvolvimento"),
      card("Revisão", "Engenharia de Software", "Qualidade e Testes"),
    ]);
    expect(grupos.map((g) => g.categoria)).toEqual(["Desenvolvimento Web", "Engenharia de Software"]);
    const engenharia = grupos[1];
    expect(engenharia.especializacoes.map((e) => e.especializacao)).toEqual(["Práticas de Desenvolvimento", "Qualidade e Testes"]);
    expect(engenharia.especializacoes[1].cards.map((c) => c.nome)).toEqual(["Testes", "Revisão"]);
  });

  it("põe as competências sem classificação num grupo próprio, no fim", () => {
    const grupos = agruparPorHierarquia([card("Solta", null, null), card("APIs", "Desenvolvimento Web", "Backend Web")]);
    expect(grupos.map((g) => g.categoria)).toEqual(["Desenvolvimento Web", null]);
    expect(grupos[1].especializacoes[0].cards.map((c) => c.nome)).toEqual(["Solta"]);
  });
});

describe("opcoesDeHierarquia", () => {
  it("junta a hierarquia da empresa e o catálogo base sem repetir, mesmo com caixa diferente", () => {
    const opcoes = opcoesDeHierarquia(
      [{ nome: "Comportamentais", tipo: "comportamental", especializacoes: [{ nome: "Relacionamento" }] }],
      [
        { tipo: "comportamental", categoria: "comportamentais", especializacao: "relacionamento" },
        { tipo: "comportamental", categoria: "Comportamentais", especializacao: "Autogestão" },
        { tipo: "tecnica", categoria: "Cloud e DevOps", especializacao: "CI/CD e Automação" },
      ],
    );
    expect(opcoes.map((o) => o.categoria)).toEqual(["Cloud e DevOps", "Comportamentais"]);
    const comportamentais = opcoes[1];
    expect(comportamentais.tipo).toBe("comportamental");
    expect(comportamentais.especializacoes).toEqual(["Autogestão", "Relacionamento"]);
  });
});
