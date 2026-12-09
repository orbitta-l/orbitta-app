import { describe, expect, it } from "vitest";
import {
  BARREIRAS,
  FRASES_DIFICULDADE,
  buscarTecnologias,
  resumoDoRegistro,
  seloDoCard,
  separarCards,
  type MeuCard,
} from "./cards";

const CATALOGO = [
  { nome: "React", apelidos: ["reactjs", "react.js"] },
  { nome: "Docker", apelidos: ["docker compose"] },
  { nome: "Node.js", apelidos: ["node", "nodejs"] },
];

function card(parcial: Partial<MeuCard>): MeuCard {
  return {
    id: "c",
    chave: "VEGA-1",
    url: "https://vega.atlassian.net/browse/VEGA-1",
    titulo: "Card",
    status: "em_andamento",
    concluidoEm: null,
    registro: null,
    ...parcial,
  };
}

describe("busca de tecnologias", () => {
  it("acha pelo apelido e mostra o nome do catálogo", () => {
    expect(buscarTecnologias("reactjs", CATALOGO).map((t) => t.nome)).toEqual(["React"]);
    expect(buscarTecnologias("NODE", CATALOGO).map((t) => t.nome)).toEqual(["Node.js"]);
  });

  it("acha por parte do nome, sem acento e sem diferença de maiúsculas", () => {
    expect(buscarTecnologias("dock", CATALOGO).map((t) => t.nome)).toEqual(["Docker"]);
  });

  it("sem termo, devolve o catálogo em ordem alfabética", () => {
    expect(buscarTecnologias("", CATALOGO).map((t) => t.nome)).toEqual(["Docker", "Node.js", "React"]);
  });
});

describe("cards do liderado", () => {
  it("separa em andamento e a fazer dos concluídos", () => {
    const { emAndamento, concluidos } = separarCards([
      card({ id: "1", status: "concluido" }),
      card({ id: "2", status: "a_fazer" }),
      card({ id: "3", status: "em_andamento" }),
    ]);
    expect(emAndamento.map((c) => c.id)).toEqual(["3", "2"]);
    expect(concluidos.map((c) => c.id)).toEqual(["1"]);
  });

  it("concluídos sem registro vêm primeiro", () => {
    const registro = { tecnologias: ["React"], dificuldade: 2, temaDificuldade: null, impedimento: "nenhum", impedimentoOutro: null, ajudas: [], atualizadoEm: "" };
    const { concluidos } = separarCards([card({ id: "a", status: "concluido", registro }), card({ id: "b", status: "concluido" })]);
    expect(concluidos.map((c) => c.id)).toEqual(["b", "a"]);
  });

  it("selo: registrado ou sem registro", () => {
    expect(seloDoCard(card({}))).toBe("Sem registro");
    expect(
      seloDoCard(card({ registro: { tecnologias: ["React"], dificuldade: 2, temaDificuldade: null, impedimento: "nenhum", impedimentoOutro: null, ajudas: [], atualizadoEm: "" } })),
    ).toBe("Registrado");
  });
});

describe("resumo do registro", () => {
  it("mostra tecnologias, dificuldade, barreira e ajuda em texto", () => {
    const resumo = resumoDoRegistro(
      { tecnologias: ["Docker", "PostgreSQL"], dificuldade: 4, temaDificuldade: "volumes do Docker", impedimento: "acesso_permissao", impedimentoOutro: null, ajudas: ["p-bruno"], atualizadoEm: "" },
      new Map([["p-bruno", "Bruno Tavares"]]),
    );
    expect(resumo).toEqual({
      tecnologias: "Docker, PostgreSQL",
      dificuldade: "4 de 5",
      barreira: "Acesso ou permissão",
      ajuda: "Bruno Tavares",
    });
  });

  it("barreira 'outro' usa o texto; sem ajuda, diz que não houve", () => {
    const resumo = resumoDoRegistro(
      { tecnologias: ["React"], dificuldade: 1, temaDificuldade: null, impedimento: "outro", impedimentoOutro: "VPN do cliente", ajudas: [], atualizadoEm: "" },
      new Map(),
    );
    expect(resumo.barreira).toBe("VPN do cliente");
    expect(resumo.ajuda).toBe("Ninguém desta vez");
  });
});

describe("textos do fluxo", () => {
  it("uma frase de apoio para cada nível de 1 a 5", () => {
    expect(Object.keys(FRASES_DIFICULDADE).map(Number)).toEqual([1, 2, 3, 4, 5]);
  });

  it("a lista de barreiras começa por 'nenhuma' e termina em 'outro'", () => {
    expect(BARREIRAS[0].valor).toBe("nenhum");
    expect(BARREIRAS[BARREIRAS.length - 1].valor).toBe("outro");
    expect(BARREIRAS).toHaveLength(7);
  });

  it("nenhum texto fala em avaliação, nota ou ponto fraco", () => {
    const textos = [...Object.values(FRASES_DIFICULDADE), ...BARREIRAS.map((b) => b.rotulo)].join(" ").toLowerCase();
    for (const palavra of ["avaliação", "nota", "ponto fraco"]) expect(textos).not.toContain(palavra);
  });
});
