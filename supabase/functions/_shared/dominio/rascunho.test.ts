import { describe, expect, it } from "vitest";
import { mensagemDoRascunho, rascunhoSemAjudas, validarRascunho } from "./rascunho.ts";

const COMPETENCIAS = [
  { id: "c-colab", nome: "Colaboração", rubrica: { M1: "Ajuda quando pedem", M2: "Oferece ajuda" } },
  { id: "c-comun", nome: "Comunicação", rubrica: {} },
];

describe("rascunho da avaliação comportamental (RF10)", () => {
  it("só ficam competências do modelo e níveis válidos; o resto vira 'ainda não observei'", () => {
    const r = validarRascunho(
      { notas: [{ competencia_id: "c-colab", nivel: "M2", motivo: "Ajudou em 3 cards" }, { competencia_id: "c-x", nivel: "M4", motivo: "?" }, { competencia_id: "c-comun", nivel: "M9", motivo: "?" }] },
      COMPETENCIAS,
    );
    expect(r).toEqual([
      { competencia_id: "c-colab", nivel: "M2", motivo: "Ajudou em 3 cards" },
      { competencia_id: "c-comun", nivel: null, motivo: "" },
    ]);
  });

  it("sem registros de ajuda, tudo fica 'ainda não observei', sem chamar a IA", () => {
    expect(rascunhoSemAjudas(COMPETENCIAS)).toEqual([
      { competencia_id: "c-colab", nivel: null, motivo: "Sem registros de ajuda neste ciclo." },
      { competencia_id: "c-comun", nivel: null, motivo: "Sem registros de ajuda neste ciclo." },
    ]);
  });

  it("a mensagem leva as ajudas (com card), as rubricas e nenhum dado de dificuldade", () => {
    const m = mensagemDoRascunho(COMPETENCIAS, [{ descricao: "Ajudou um colega no card VEGA-7" }]);
    expect(m).toContain("VEGA-7");
    expect(m).toContain("Oferece ajuda");
    expect(m.toLowerCase()).not.toContain("dificuldade");
  });
});
