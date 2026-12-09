import { describe, expect, it } from "vitest";
import { gruposDeRadar, linhasDaComparacao, seloDoCiclo, selecaoValida, tarefasAtivas } from "./time";
import type { CompetenciaDaPessoa } from "@/features/painel/painel";

const HOJE = new Date("2026-12-09T12:00:00Z");

describe("selo do ciclo de avaliação", () => {
  it("sem ciclo aberto: em dia", () => {
    expect(seloDoCiclo(null, HOJE)).toBe("Em dia");
    expect(seloDoCiclo({ status: "agendado", prazo_em: "2027-03-01" }, HOJE)).toBe("Em dia");
    expect(seloDoCiclo({ status: "concluido", prazo_em: "2026-11-01" }, HOJE)).toBe("Em dia");
  });

  it("aberto dentro do prazo: pendente; depois do prazo: atrasada", () => {
    expect(seloDoCiclo({ status: "aberto", prazo_em: "2026-12-20" }, HOJE)).toBe("Pendente");
    expect(seloDoCiclo({ status: "autoavaliacao_feita", prazo_em: "2026-12-01" }, HOJE)).toBe("Atrasada");
  });
});

describe("tarefas ativas", () => {
  it("cards em andamento da pessoa, com as tecnologias do registro, e o contador de concluídos sem registro", () => {
    const cards = [
      { id: "c1", chave_externa: "VEGA-1", url: "u1", titulo: "Tela", status: "em_andamento", responsavel_id: "ana" },
      { id: "c2", chave_externa: "VEGA-2", url: "u2", titulo: "API", status: "concluido", responsavel_id: "ana" },
      { id: "c3", chave_externa: "VEGA-3", url: "u3", titulo: "Outro", status: "em_andamento", responsavel_id: "bruno" },
    ];
    const registros = [{ card_id: "c1", pessoa_id: "ana", tecnologias: ["React"] }];
    expect(tarefasAtivas("ana", cards, registros)).toEqual({
      emAndamento: [{ id: "c1", chave: "VEGA-1", url: "u1", titulo: "Tela", tecnologias: ["React"] }],
      concluidosSemRegistro: 1,
    });
  });
});

const comp = (id: string, nome: string, tipo: "tecnica" | "comportamental", comprovado: CompetenciaDaPessoa["comprovado"], categoria = "Programação"): CompetenciaDaPessoa => ({
  competenciaId: id,
  nome,
  tipo,
  categoria,
  especializacao: null,
  doCargo: true,
  situacao: comprovado ? "demonstrada" : "nao_observada",
  comprovado,
  declarado: null,
  evidencias: [],
});

describe("comparação de perfis (RF23)", () => {
  const time = ["ana", "bruno", "carla", "diego", "elisa"];

  it("escolhe de 2 a 4 liderados, só do próprio time", () => {
    expect(selecaoValida(["ana"], time)).toBe(false);
    expect(selecaoValida(["ana", "bruno"], time)).toBe(true);
    expect(selecaoValida(["ana", "bruno", "carla", "diego", "elisa"], time)).toBe(false);
    expect(selecaoValida(["ana", "pessoa-de-outro-time"], time)).toBe(false);
  });

  it("pessoas em ordem alfabética, nunca do melhor para o pior", () => {
    const { pessoas } = linhasDaComparacao(
      [
        { id: "z", nome: "Zé Lima", competencias: [comp("c1", "React", "tecnica", "M4")] },
        { id: "a", nome: "Ana Ribeiro", competencias: [comp("c1", "React", "tecnica", "M1")] },
      ],
      {},
    );
    expect(pessoas.map((p) => p.nome)).toEqual(["Ana Ribeiro", "Zé Lima"]);
  });

  it("filtra por tipo e categoria e dá o nível de 0 a 4 por pessoa", () => {
    const { competencias } = linhasDaComparacao(
      [
        { id: "a", nome: "Ana", competencias: [comp("c1", "React", "tecnica", "M2"), comp("c2", "Colaboração", "comportamental", "M1", "Comportamento")] },
        { id: "b", nome: "Bruno", competencias: [comp("c1", "React", "tecnica", null)] },
      ],
      { tipo: "tecnica" },
    );
    expect(competencias).toEqual([expect.objectContaining({ id: "c1", nome: "React", niveis: { a: 2, b: 0 } })]);
  });

  it("radar com até 2 pessoas; com 3 ou 4, um pequeno radar por pessoa", () => {
    expect(gruposDeRadar(["a", "b"])).toEqual([["a", "b"]]);
    expect(gruposDeRadar(["a", "b", "c"])).toEqual([["a"], ["b"], ["c"]]);
    expect(gruposDeRadar(["a", "b", "c", "d"])).toHaveLength(4);
  });
});
