import { describe, expect, it } from "vitest";
import { LIMITE_VERTICAL, ordenarPorValor } from "./barras";

describe("ordenarPorValor", () => {
  it("ordena pela soma das séries, do maior para o menor; empate em ordem alfabética", () => {
    const linhas = ordenarPorValor(
      [
        { rotulo: "Testes", comprovaram: 1, declararam: 1 },
        { rotulo: "APIs REST", comprovaram: 2, declararam: 0 },
        { rotulo: "Git", comprovaram: 2, declararam: 2 },
        { rotulo: "Docker", comprovaram: 0, declararam: 0 },
      ],
      ["comprovaram", "declararam"],
    );
    expect(linhas.map((l) => l.rotulo)).toEqual(["Git", "APIs REST", "Testes", "Docker"]);
  });

  it("mais de 8 itens não cabem em barras verticais", () => {
    expect(LIMITE_VERTICAL).toBe(8);
  });
});
