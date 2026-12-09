import { describe, expect, it } from "vitest";
import {
  competenciasDaPessoa,
  concluidosSemRegistro,
  distribuicaoDeNiveis,
  filtrarCompetencias,
  impedimentosPorCategoria,
  mapaDeHabilidades,
  opcoesDeFiltro,
  pontosDaMatriz,
  situacoesDaPrimeiraAvaliacao,
  ultimaPorPessoa,
} from "./painel";
import { estadoDoPainel } from "./estado";

describe("painel do líder", () => {
  it("primeira avaliação só conclui com autoavaliação e comportamental", () => {
    const s = situacoesDaPrimeiraAvaliacao(
      ["ana", "bruno", "carla"],
      [{ pessoa_id: "ana", status: "concluida" }, { pessoa_id: "bruno", status: "concluida" }],
      [{ pessoa_id: "ana", status: "concluida" }, { pessoa_id: "carla", status: "pendente" }],
    );
    expect(s.get("ana")).toEqual({ autoavaliacao: true, comportamental: true, concluida: true });
    expect(s.get("bruno")?.concluida).toBe(false);
    expect(s.get("carla")).toEqual({ autoavaliacao: false, comportamental: false, concluida: false });
    const concluidas = [...s.values()].filter((x) => x.concluida).length;
    expect(estadoDoPainel(concluidas)).toBe("ativo");
  });

  it("usa o cálculo de maturidade mais recente", () => {
    const m = ultimaPorPessoa([
      { pessoa_id: "ana", calculado_em: "2026-12-08T10:00:00Z", nivel: "M1" },
      { pessoa_id: "ana", calculado_em: "2026-12-08T12:00:00Z", nivel: "M2" },
    ]);
    expect(m.get("ana")?.nivel).toBe("M2");
  });

  it("impedimentos por categoria, sem 'nenhum'", () => {
    expect(
      impedimentosPorCategoria([{ impedimento: "nenhum" }, { impedimento: "acesso_permissao" }, { impedimento: "acesso_permissao" }]),
    ).toEqual([{ categoria: "acesso_permissao", rotulo: "Acesso ou permissão", cards: 2, dias: 0 }]);
  });

  it("barreiras por categoria contam também as já resolvidas e somam o tempo travado (RF15)", () => {
    const agora = new Date("2026-12-09T12:00:00Z");
    expect(
      impedimentosPorCategoria(
        [
          // Resolvida: voltou para "nenhuma" depois de 1 dia.
          { impedimento: "nenhum", impedimento_registrado: "acesso_permissao", impedimento_desde: "2026-12-07T12:00:00Z", impedimento_ate: "2026-12-08T12:00:00Z" },
          // Aberta há 1 dia.
          { impedimento: "acesso_permissao", impedimento_registrado: "acesso_permissao", impedimento_desde: "2026-12-08T12:00:00Z", impedimento_ate: null },
          // Marcada depois de o card concluir: conta, sem tempo.
          { impedimento: "outro", impedimento_registrado: "outro", impedimento_desde: null, impedimento_ate: null },
        ],
        agora,
      ),
    ).toEqual([
      { categoria: "acesso_permissao", rotulo: "Acesso ou permissão", cards: 2, dias: 2 },
      { categoria: "outro", rotulo: "Outro", cards: 1, dias: 0 },
    ]);
  });
});

describe("cards concluídos sem registro (lembrete do líder)", () => {
  it("conta por liderado só os cards concluídos que o responsável ainda não registrou", () => {
    const cards = [
      { id: "c1", responsavel_id: "ana", status: "concluido" },
      { id: "c2", responsavel_id: "ana", status: "concluido" },
      { id: "c3", responsavel_id: "ana", status: "em_andamento" },
      { id: "c4", responsavel_id: "bruno", status: "concluido" },
      { id: "c5", responsavel_id: null, status: "concluido" },
    ];
    const registros = [
      { card_id: "c1", pessoa_id: "ana" },
      { card_id: "c4", pessoa_id: "bruno" },
    ];
    expect(concluidosSemRegistro(cards, registros)).toEqual(new Map([["ana", 1]]));
  });

  it("sem cards concluídos pendentes, ninguém aparece", () => {
    expect(concluidosSemRegistro([{ id: "c1", responsavel_id: "ana", status: "concluido" }], [{ card_id: "c1", pessoa_id: "ana" }]).size).toBe(0);
  });
});

describe("pontos da matriz de maturidade", () => {
  const liderados = [
    { id: "ana", nome: "Ana", cargo: "Estagiário" },
    { id: "bruno", nome: "Bruno", cargo: null },
    { id: "carla", nome: "Carla", cargo: "Pleno" },
    { id: "diego", nome: "Diego", cargo: "Júnior" },
  ];
  const maturidades = new Map([
    ["ana", { nivel_tecnico: "em_formacao", nivel_comportamental: "M3" }],
    ["bruno", { nivel_tecnico: "M3", nivel_comportamental: "M1" }],
    ["carla", { nivel_tecnico: "M4", nivel_comportamental: "M3" }],
    ["diego", { nivel_tecnico: "M4", nivel_comportamental: "M3" }],
  ]);
  const concluidas = new Set(["ana", "bruno", "carla", "diego"]);

  it("põe técnico no eixo vertical, comportamental no horizontal e o quadrante pela posição", () => {
    const pts = pontosDaMatriz(liderados, maturidades, concluidas);
    const ana = pts.find((p) => p.id_liderado === "ana")!;
    expect(ana.eixo_x_tecnico_geral).toBe(1);
    expect(ana.eixo_y_comportamental).toBe(3);
    expect(ana.nivel_maturidade).toBe("M2");
    expect(pts.find((p) => p.id_liderado === "bruno")).toMatchObject({ nivel_maturidade: "M3", cargo: "Sem cargo" });
    expect(pts.find((p) => p.id_liderado === "carla")?.nivel_maturidade).toBe("M4");
  });

  it("separa pessoas no mesmo ponto sem mudar os níveis", () => {
    const pts = pontosDaMatriz(liderados, maturidades, concluidas);
    const carla = pts.find((p) => p.id_liderado === "carla")!;
    const diego = pts.find((p) => p.id_liderado === "diego")!;
    expect(carla.eixo_x_tecnico_geral).toBe(diego.eixo_x_tecnico_geral);
    expect([carla.posicao_x, carla.posicao_y]).not.toEqual([diego.posicao_x, diego.posicao_y]);
    for (const p of [carla, diego]) {
      expect(p.posicao_x).toBeGreaterThanOrEqual(1);
      expect(p.posicao_x).toBeLessThanOrEqual(4);
    }
  });

  it("deixa de fora quem não concluiu a primeira avaliação", () => {
    const pts = pontosDaMatriz(liderados, maturidades, new Set(["carla"]));
    expect(pts.map((p) => p.id_liderado)).toEqual(["carla"]);
  });
});

describe("competências do time: declararam e comprovaram", () => {
  const info = new Map([
    ["react", { nome: "React", tipo: "tecnica" as const, categoria: "Desenvolvimento Web", especializacao: "Frontend" }],
    ["css", { nome: "CSS", tipo: "tecnica" as const, categoria: "Desenvolvimento Web", especializacao: "Frontend" }],
    ["ml", { nome: "Modelos de ML", tipo: "tecnica" as const, categoria: "Ciência de Dados e IA", especializacao: "Machine Learning" }],
    ["colab", { nome: "Colaboração", tipo: "comportamental" as const, categoria: "Comportamento", especializacao: null }],
  ]);
  const ev = (pessoa_id: string, competencia_id: string, tipo: string, forca: number, nivel: "M1" | "M2" | "M3" | "M4" | null = null) => ({
    pessoa_id,
    competencia_id,
    tipo,
    forca,
    nivel,
  });

  it("conta pessoas que declararam e que comprovaram, por categoria e nome; autoavaliação nunca comprova", () => {
    const mapa = mapaDeHabilidades(
      [
        ev("ana", "react", "autoavaliacao", 1, "M2"),
        ev("bia", "react", "autoavaliacao", 1, "M3"),
        ev("ana", "react", "card", 2),
        ev("ana", "react", "card", 2),
        ev("bia", "react", "card", 2),
        ev("caio", "ml", "autoavaliacao", 1, "M1"),
        ev("caio", "ml", "autoavaliacao", 1, "M1"),
        ev("davi", "css", "autoavaliacao", 1, null),
        ev("davi", "fora", "card", 4),
        ev("ana", "colab", "avaliacao_comportamental", 3, "M2"),
        ...[1, 2, 3, 4].map(() => ev("eva", "css", "autoavaliacao", 1, "M4")),
      ],
      info,
    );
    expect(mapa.map((m) => [m.nome, m.declararam, m.comprovaram])).toEqual([
      ["Modelos de ML", 1, 0],
      ["Colaboração", 0, 1],
      ["CSS", 1, 0],
      ["React", 2, 1],
    ]);
    expect(mapa[3]).toMatchObject({ tipo: "tecnica", categoria: "Desenvolvimento Web", especializacao: "Frontend" });
  });

  it("filtra por tipo, categoria, especialização e competências, e oferece só as opções que existem", () => {
    const itens = [
      { competenciaId: "react", tipo: "tecnica" as const, categoria: "Web", especializacao: "Frontend" },
      { competenciaId: "node", tipo: "tecnica" as const, categoria: "Web", especializacao: "Backend" },
      { competenciaId: "ml", tipo: "tecnica" as const, categoria: "Dados", especializacao: "ML" },
      { competenciaId: "colab", tipo: "comportamental" as const, categoria: "Comportamento", especializacao: null },
    ];
    const ids = (f: Parameters<typeof filtrarCompetencias>[1]) => filtrarCompetencias(itens, f).map((i) => i.competenciaId);
    expect(ids({ tipo: "tecnica" })).toEqual(["react", "node", "ml"]);
    expect(ids({ tipo: "todas", categoria: "Web", especializacao: "Backend" })).toEqual(["node"]);
    expect(ids({ competencias: new Set(["ml", "colab"]) })).toEqual(["ml", "colab"]);
    expect(opcoesDeFiltro(itens, { tipo: "tecnica", categoria: "Web" })).toEqual({
      categorias: ["Dados", "Web"],
      especializacoes: ["Backend", "Frontend"],
    });
  });
});

describe("distribuição de níveis do time", () => {
  it("conta pessoas por nível na visão escolhida, sempre com as cinco casas", () => {
    const m = (nivel: string, nivel_tecnico: string, nivel_comportamental: string) => ({ nivel, nivel_tecnico, nivel_comportamental }) as never;
    const lista = [m("M1", "em_formacao", "M2"), m("M2", "M2", "M3"), m("M1", "em_formacao", "M2")];
    expect(distribuicaoDeNiveis(lista, "tecnico")).toEqual([
      { nivel: "em_formacao", pessoas: 2 },
      { nivel: "M1", pessoas: 0 },
      { nivel: "M2", pessoas: 1 },
      { nivel: "M3", pessoas: 0 },
      { nivel: "M4", pessoas: 0 },
    ]);
    expect(distribuicaoDeNiveis(lista, "geral").map((d) => d.pessoas)).toEqual([0, 2, 1, 0, 0]);
  });
});

describe("competências de uma pessoa (radar da ficha)", () => {
  const info = new Map([
    ["react", { nome: "React", tipo: "tecnica" as const, categoria: "Web", especializacao: "Frontend" }],
    ["git", { nome: "Git", tipo: "tecnica" as const, categoria: "Engenharia", especializacao: "Fluxo" }],
    ["ml", { nome: "ML", tipo: "tecnica" as const, categoria: "Dados", especializacao: "ML" }],
    ["sql", { nome: "SQL", tipo: "tecnica" as const, categoria: "Dados", especializacao: "Análise" }],
    ["colab", { nome: "Colaboração", tipo: "comportamental" as const, categoria: "Comportamento", especializacao: null }],
  ]);
  const doModelo = [
    { competenciaId: "react", tipo: "tecnica" as const, situacao: "demonstrada" as const, nivel: "M2" as const, evidencias: ["e1"] },
    { competenciaId: "git", tipo: "tecnica" as const, situacao: "nao_observada" as const, nivel: null, evidencias: [] },
    { competenciaId: "colab", tipo: "comportamental" as const, situacao: "demonstrada" as const, nivel: "M3" as const, evidencias: ["e9"] },
  ];
  const ev = (id: string, competencia_id: string, tipo: string, forca: number, nivel: "M1" | "M2" | "M3" | "M4" | null = null) => ({
    id,
    competencia_id,
    tipo,
    forca,
    nivel,
  });

  it("junta o cargo e o que está fora dele, com o nível declarado ao lado do comprovado", () => {
    const r = competenciasDaPessoa(
      doModelo,
      [
        ev("e1", "react", "card", 2),
        ev("e2", "react", "autoavaliacao", 1, "M3"),
        ev("e3", "ml", "autoavaliacao", 1, "M2"),
        ev("e4", "sql", "card", 2),
        ev("e5", "sql", "card", 2),
        ev("e6", "sql", "etapa", 4),
        ev("e9", "colab", "avaliacao_comportamental", 3, "M3"),
      ],
      info,
    );
    const porId = new Map(r.map((c) => [c.competenciaId, c]));
    expect(porId.get("react")).toMatchObject({ doCargo: true, comprovado: "M2", declarado: "M3", situacao: "demonstrada" });
    expect(porId.get("git")).toMatchObject({ doCargo: true, comprovado: null, declarado: null, situacao: "nao_observada" });
    // Fora do cargo: o nível sai da mesma régua de força (2 + 2 + 4 = 8, M2).
    expect(porId.get("sql")).toMatchObject({ doCargo: false, comprovado: "M2", declarado: null, situacao: "demonstrada" });
    // Só declarada: aparece, mas nada comprovado.
    expect(porId.get("ml")).toMatchObject({ doCargo: false, comprovado: null, declarado: "M2", situacao: "nao_observada" });
    expect(porId.get("colab")).toMatchObject({ tipo: "comportamental", comprovado: "M3" });
    expect(r.map((c) => c.nome)).toEqual(["Colaboração", "ML", "SQL", "Git", "React"]);
  });
});
