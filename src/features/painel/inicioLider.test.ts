import { describe, expect, it } from "vitest";
import { abaMaisPopulada, numerosDoTime, pessoasEmAtencao, pessoasSemRegistro, semanaDosCiclos } from "./inicioLider";

const liderados = [
  { id: "p-joana", nome: "Joana Souza" },
  { id: "p-bruno", nome: "Bruno Dias" },
  { id: "p-carla", nome: "Carla Mendes" },
];
const hoje = new Date("2026-12-09T10:00:00-03:00"); // quarta-feira

describe("numerosDoTime", () => {
  it("conta liderados, desafios abertos e etapas comprovadas no trimestre, sem porcentagem", () => {
    expect(
      numerosDoTime({
        liderados,
        barreiras: [{ status: "aberta" }, { status: "aberta" }, { status: "superada" }],
        etapas: [
          { status: "comprovada", comprovada_em: "2026-10-02T10:00:00-03:00" },
          { status: "comprovada", comprovada_em: "2026-09-30T10:00:00-03:00" },
          { status: "ativa", comprovada_em: null },
        ],
        hoje,
      }),
    ).toEqual({ liderados: 3, desafiosAbertos: 2, etapasNoTrimestre: 1 });
  });
});

describe("pessoasEmAtencao", () => {
  it("lista quem tem desafio aberto ou barreira ativa, com o motivo em texto e o total, em ordem alfabética", () => {
    const lista = pessoasEmAtencao(
      liderados,
      [
        { pessoa_id: "p-joana", status: "aberta" },
        { pessoa_id: "p-joana", status: "aberta" },
        { pessoa_id: "p-carla", status: "superada" },
        { pessoa_id: null, status: "aberta" },
      ],
      [
        { pessoa_id: "p-bruno", impedimento: "acesso_permissao" },
        { pessoa_id: "p-joana", impedimento: "nenhum" },
        { pessoa_id: "p-joana", impedimento: "dependencia_externa" },
      ],
    );
    expect(lista).toEqual([
      { id: "p-bruno", nome: "Bruno Dias", motivo: "1 barreira de fora do time", numero: 1 },
      { id: "p-joana", nome: "Joana Souza", motivo: "2 desafios abertos · 1 barreira de fora do time", numero: 3 },
    ]);
  });
});

describe("pessoasSemRegistro", () => {
  it("lista quem tem cards concluídos sem registro, em ordem alfabética", () => {
    expect(pessoasSemRegistro(liderados, new Map([["p-joana", 2], ["p-carla", 1]]))).toEqual([
      { id: "p-carla", nome: "Carla Mendes", motivo: "1 card concluído sem registro", numero: 1 },
      { id: "p-joana", nome: "Joana Souza", motivo: "2 cards concluídos sem registro", numero: 2 },
    ]);
  });
});

describe("semanaDosCiclos", () => {
  const nomes = new Map(liderados.map((l) => [l.id, l.nome]));

  it("monta seg a sex da semana, marca hoje e põe prazos e aberturas no dia certo", () => {
    const semana = semanaDosCiclos(
      [
        { pessoa_id: "p-joana", status: "aberto", abre_em: "2026-12-01", prazo_em: "2026-12-10", proxima_em: null },
        { pessoa_id: "p-bruno", status: "agendado", abre_em: "2026-12-07", prazo_em: "2026-12-21", proxima_em: null },
        { pessoa_id: "p-carla", status: "concluido", abre_em: "2026-09-01", prazo_em: "2026-09-15", proxima_em: "2026-12-11" },
        // Ciclo já aberto: a "próxima abertura" do ciclo concluído não aparece de novo.
        { pessoa_id: "p-bruno", status: "concluido", abre_em: "2026-09-01", prazo_em: "2026-09-15", proxima_em: "2026-12-07" },
      ],
      nomes,
      hoje,
    );
    expect(semana.map((d) => d.chave)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"]);
    expect(semana.map((d) => d.rotulo)).toEqual(["seg", "ter", "qua", "qui", "sex"]);
    expect(semana[2].hoje).toBe(true);
    expect(semana[0].eventos).toEqual([{ pessoaId: "p-bruno", texto: "Ciclo de avaliação de Bruno Dias abre" }]);
    expect(semana[3].eventos).toEqual([{ pessoaId: "p-joana", texto: "Prazo da avaliação de Joana Souza" }]);
    expect(semana[4].eventos).toEqual([{ pessoaId: "p-carla", texto: "Próximo ciclo de Carla Mendes abre" }]);
  });

  it("no fim de semana, mostra a semana seguinte", () => {
    const sabado = new Date("2026-12-12T10:00:00-03:00");
    expect(semanaDosCiclos([], nomes, sabado)[0].chave).toBe("2026-12-14");
  });
});

describe("abaMaisPopulada", () => {
  it("escolhe a aba com mais dados; empate fica com a primeira da lista", () => {
    expect(abaMaisPopulada([["competencias", 36], ["etapas", 0], ["barreiras", 3]])).toBe("competencias");
    expect(abaMaisPopulada([["competencias", 0], ["etapas", 2], ["barreiras", 2]])).toBe("etapas");
    expect(abaMaisPopulada([["competencias", 0], ["etapas", 0]])).toBe("competencias");
  });
});
