import { describe, expect, it } from "vitest";
import {
  filtrarPorTema,
  historicoEnxuto,
  montarFontes,
  pessoaDoTime,
  RESPOSTA_SEM_ACESSO,
  validarResposta,
} from "./copiloto.ts";
import type { TecnologiaCatalogo } from "./tecnologias.ts";

const CATALOGO: TecnologiaCatalogo[] = [
  { nome: "Jest", apelidos: [], palavras_competencia: ["teste", "testes"] },
  { nome: "Cypress", apelidos: [], palavras_competencia: ["teste", "testes", "e2e"] },
  { nome: "Docker", apelidos: [], palavras_competencia: ["container"] },
];

const MEMBROS = [
  { id: "p-carla", nome: "Carla Mendes" },
  { id: "p-bruno", nome: "Bruno Tavares" },
];

const BASE = montarFontes({
  membros: MEMBROS,
  evidencias: [
    { pessoa_id: "p-carla", tecnologia: "Jest", competencia: null, tipo: "card", descricao: "Jest no card VEGA-17", url_origem: "https://vega/browse/VEGA-17" },
    { pessoa_id: "p-bruno", tecnologia: "Docker", competencia: null, tipo: "card", descricao: "Docker no card VEGA-3", url_origem: "https://vega/browse/VEGA-3" },
    // Evidência de alguém fora do time (não deveria chegar, mas se chegar, não vira fonte).
    { pessoa_id: "p-outro", tecnologia: "Jest", competencia: null, tipo: "card", descricao: "Jest no card X-1", url_origem: "https://x/browse/X-1" },
  ],
  registros: [
    { pessoa_id: "p-bruno", tecnologias: ["Jest"], dificuldade: 5, tema_dificuldade: "testes com datas", impedimento: "acesso_permissao", impedimento_registrado: "acesso_permissao", card: { chave: "VEGA-7", url: "https://vega/browse/VEGA-7" } },
  ],
  desafios: [{ pessoa_id: "p-bruno", tecnologia: "Jest", escopo: "individual" }],
  etapas: [],
});

describe("fontes do copiloto", () => {
  it("só pessoas do time viram fonte, com link e nome", () => {
    expect(BASE.every((f) => f.pessoaId === null || MEMBROS.some((m) => m.id === f.pessoaId))).toBe(true);
    expect(BASE.find((f) => f.url === "https://vega/browse/VEGA-17")?.pessoa).toBe("Carla Mendes");
  });

  it("barreira é obstáculo de fora do time, nunca necessidade de aprender", () => {
    const barreiras = BASE.filter((f) => f.tipo === "barreira");
    expect(barreiras).toHaveLength(1);
    for (const b of barreiras) {
      expect(b.descricao).toContain("fora do time");
      expect(b.descricao.toLowerCase()).not.toMatch(/precisa aprender|falta de conhecimento|ponto fraco/);
    }
  });

  it("o tema 'testes' encontra Jest e Cypress pelo catálogo", () => {
    const achadas = filtrarPorTema(BASE, "testes", CATALOGO);
    expect(achadas.length).toBeGreaterThan(0);
    expect(achadas.every((f) => /jest|cypress|teste/i.test(f.assunto + " " + f.descricao))).toBe(true);
    expect(achadas.some((f) => f.assunto === "Docker")).toBe(false);
  });

  it("sem tema, devolve todas (até o limite)", () => {
    expect(filtrarPorTema(BASE, "", CATALOGO)).toHaveLength(BASE.length);
  });

  it("ids F1, F2... em ordem e únicos", () => {
    expect(BASE.map((f) => f.id)).toEqual(BASE.map((_, i) => `F${i + 1}`));
  });
});

describe("pessoa citada na pergunta", () => {
  it("do time: devolve a pessoa", () => {
    expect(pessoaDoTime("carla", MEMBROS)).toEqual({ situacao: "do_time", id: "p-carla" });
  });

  it("fora do time: sem acesso", () => {
    expect(pessoaDoTime("Marina Alves", MEMBROS)).toEqual({ situacao: "fora_do_time" });
    expect(RESPOSTA_SEM_ACESSO).toBe("Você não tem acesso aos dados dessa pessoa.");
  });

  it("sem pessoa citada: nada a conferir", () => {
    expect(pessoaDoTime(null, MEMBROS)).toEqual({ situacao: "nenhuma" });
  });
});

describe("validação da resposta", () => {
  it("afirmação sem fonte é descartada; fonte inexistente também", () => {
    const r = validarResposta(
      {
        afirmacoes: [
          { texto: "Carla usou Jest em vários cards.", fontes: ["F1"] },
          { texto: "Inventada, sem fonte.", fontes: [] },
          { texto: "Com fonte que não existe.", fontes: ["F99"] },
        ],
        sem_dados: false,
      },
      BASE,
    );
    expect(r.afirmacoes).toHaveLength(1);
    expect(r.afirmacoes[0].links[0]).toMatchObject({ url: "https://vega/browse/VEGA-17", pessoaId: "p-carla" });
  });

  it("sem afirmações válidas, responde que não há dados", () => {
    expect(validarResposta({ afirmacoes: [{ texto: "x", fontes: [] }] }, BASE).semDados).toBe(true);
    expect(validarResposta("lixo", BASE).semDados).toBe(true);
  });

  it("pessoas citadas nas afirmações aparecem em ordem alfabética nos links", () => {
    const r = validarResposta({ afirmacoes: [{ texto: "Duas pessoas.", fontes: ["F1", "F2"] }] }, BASE);
    expect(r.afirmacoes[0].links.map((l) => l.rotulo.split(" ·")[0])).toEqual(["Bruno Tavares", "Carla Mendes"]);
  });
});

describe("histórico", () => {
  it("manda no máximo 3 trocas ao backend", () => {
    const trocas = Array.from({ length: 5 }, (_, i) => ({ pergunta: `p${i}`, resposta: `r${i}` }));
    expect(historicoEnxuto(trocas).map((t) => t.pergunta)).toEqual(["p2", "p3", "p4"]);
  });
});
