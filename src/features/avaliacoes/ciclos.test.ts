import { describe, expect, it } from "vitest";
import { codigoDoCiclo, PRAZO_DIAS, prazoDoCiclo, proximaAbertura, secoesDosCiclos } from "./ciclos";

describe("ciclo trimestral (ADR 0015)", () => {
  it("código pelo trimestre em que abre", () => {
    expect(codigoDoCiclo("2026-12-09")).toBe("2026-T4");
    expect(codigoDoCiclo("2027-03-09")).toBe("2027-T1");
    expect(codigoDoCiclo("2027-04-01")).toBe("2027-T2");
  });

  it("ciclo concluído agenda o próximo para 3 meses depois", () => {
    expect(proximaAbertura("2026-12-09")).toBe("2027-03-09");
    expect(proximaAbertura("2026-11-30")).toBe("2027-02-28");
  });

  it("prazo de 14 dias a partir da abertura", () => {
    expect(PRAZO_DIAS).toBe(14);
    expect(prazoDoCiclo("2026-12-20")).toBe("2027-01-03");
  });
});

describe("seções da tela Avaliações", () => {
  const pessoas = new Map([
    ["z", "Zé"],
    ["a", "Ana"],
    ["b", "Bruno"],
    ["c", "Carla"],
  ]);

  it("pendentes (autoavaliação feita), aguardando, próximas e concluídas, cada uma em ordem alfabética", () => {
    const s = secoesDosCiclos(
      [
        { pessoa_id: "z", ciclo: "2026-T4", status: "autoavaliacao_feita", abre_em: "2026-12-01", prazo_em: "2026-12-15", proxima_em: null, concluido_em: null },
        { pessoa_id: "a", ciclo: "2026-T4", status: "autoavaliacao_feita", abre_em: "2026-12-01", prazo_em: "2026-12-15", proxima_em: null, concluido_em: null },
        { pessoa_id: "b", ciclo: "2026-T4", status: "aberto", abre_em: "2026-12-05", prazo_em: "2026-12-19", proxima_em: null, concluido_em: null },
        { pessoa_id: "c", ciclo: "2027-T1", status: "agendado", abre_em: "2027-03-01", prazo_em: "2027-03-15", proxima_em: null, concluido_em: null },
      ],
      pessoas,
    );
    expect(s.pendentes.map((c) => c.nome)).toEqual(["Ana", "Zé"]);
    expect(s.aguardando.map((c) => c.nome)).toEqual(["Bruno"]);
    expect(s.proximas.map((c) => c.nome)).toEqual(["Carla"]);
    expect(s.concluidas).toEqual([]);
  });
});
