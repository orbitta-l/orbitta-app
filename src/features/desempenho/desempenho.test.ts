import { describe, expect, it } from "vitest";
import { barreirasAbertas, destaquesDoTime, etapasPorMes, gapsDoTime, paraCsv, prontidaoPorLiderado } from "./desempenho";

const pessoas = [
  {
    id: "zeca", nome: "Zeca",
    competencias: [
      { competenciaId: "react", nome: "React", tipo: "tecnica" as const, nivel: "M3" as const, situacao: "demonstrada" as const },
      { competenciaId: "colab", nome: "Colaboração", tipo: "comportamental" as const, nivel: null, situacao: "nao_observada" as const },
    ],
    esperado: new Map([["react", "M2" as const], ["colab", "M2" as const]]),
  },
  {
    id: "ana", nome: "Ana",
    competencias: [
      { competenciaId: "react", nome: "React", tipo: "tecnica" as const, nivel: "M1" as const, situacao: "demonstrada" as const },
      { competenciaId: "docker", nome: "Docker", tipo: "tecnica" as const, nivel: "M1" as const, situacao: "em_formacao" as const },
    ],
    esperado: new Map([["react", "M2" as const], ["docker", "M3" as const]]),
  },
];

describe("distância para o modelo de cargo", () => {
  it("nível médio atual contra o esperado, ordenado pela maior distância; não observada fica fora da conta", () => {
    const { linhas, naoObservadas } = gapsDoTime(pessoas);
    expect(linhas.map((l) => [l.nome, l.esperado, l.medio, l.distancia, l.abaixo])).toEqual([
      ["Docker", 3, 1, 2, 1],
      ["React", 2, 2, 0, 1],
    ]);
    expect(naoObservadas).toEqual([{ competenciaId: "colab", nome: "Colaboração", pessoas: 1 }]);
  });

  it("filtra por tipo", () => {
    expect(gapsDoTime(pessoas, { tipo: "comportamental" }).linhas).toEqual([]);
  });
});

describe("destaques do time", () => {
  it("são competências, nunca pessoas", () => {
    const d = destaquesDoTime(gapsDoTime(pessoas).linhas);
    const texto = JSON.stringify(d);
    expect(texto).not.toMatch(/zeca|ana/i);
    expect(d.maisFortes.map((c) => c.nome)).toEqual(["React", "Docker"]);
    expect(d.ondeMaisPrecisaCrescer.map((c) => c.nome)).toEqual(["Docker"]);
    expect(d.maisFortes.length).toBeLessThanOrEqual(5);
  });
});

describe("prontidão por liderado", () => {
  it("em ordem alfabética, com cargo e percentual", () => {
    expect(
      prontidaoPorLiderado(
        [{ id: "zeca", nome: "Zeca", cargo: "Dev I" }, { id: "ana", nome: "Ana", cargo: "Estagiário" }],
        new Map([["zeca", { prontidao_pct: 90 }], ["ana", { prontidao_pct: 40 }]]),
      ),
    ).toEqual([
      { id: "ana", nome: "Ana", cargo: "Estagiário", pct: 40 },
      { id: "zeca", nome: "Zeca", cargo: "Dev I", pct: 90 },
    ]);
  });
});

describe("etapas comprovadas por mês", () => {
  it("conta por mês no período e, ao comparar, o mesmo intervalo anterior", () => {
    const agora = new Date("2026-12-15T12:00:00Z");
    const r = etapasPorMes(["2026-12-01T10:00:00Z", "2026-11-03T10:00:00Z", "2026-11-20T10:00:00Z", "2026-09-10T10:00:00Z"], 3, agora);
    expect(r.map((m) => [m.mes, m.etapas, m.anterior])).toEqual([
      ["2026-10", 0, 0],
      ["2026-11", 2, 0],
      ["2026-12", 1, 1],
    ]);
  });
});

describe("barreiras abertas agora", () => {
  it("lista card, liderado, categoria e dias, por nome", () => {
    const agora = new Date("2026-12-09T12:00:00Z");
    expect(
      barreirasAbertas(
        [
          { pessoa_id: "zeca", impedimento: "acesso_permissao", impedimento_desde: "2026-12-07T12:00:00Z", dificuldade: 5, card: { chave: "V-2", url: "u2" } },
          { pessoa_id: "ana", impedimento: "nenhum", impedimento_desde: null, dificuldade: 1, card: { chave: "V-1", url: "u1" } },
        ],
        new Map([["zeca", "Zeca"], ["ana", "Ana"]]),
        agora,
      ),
    ).toEqual([{ chave: "V-2", url: "u2", pessoa: "Zeca", categoria: "Acesso ou permissão", dias: 2 }]);
  });
});

describe("dificuldade nunca reduz um número do Desempenho (regra 6)", () => {
  it("a mesma entrada com dificuldade 1 ou 5 dá os mesmos números", () => {
    const com = (dificuldade: number) => pessoas.map((p) => ({ ...p, dificuldade }));
    expect(gapsDoTime(com(5))).toEqual(gapsDoTime(com(1)));
  });
});

describe("exportar CSV", () => {
  it("escapa aspas e separa por ponto e vírgula", () => {
    expect(paraCsv([{ a: "x;y", b: 'diz "oi"' }], [{ chave: "a", rotulo: "A" }, { chave: "b", rotulo: "B" }])).toBe('A;B\n"x;y";"diz ""oi"""');
  });
});
