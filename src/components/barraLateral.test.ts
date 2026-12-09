import { describe, it, expect } from "vitest";
import { CHAVE_BARRA_RECOLHIDA, gravarRecolhida, lerRecolhida } from "./barraLateral";

function storageFalso(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    getItem: (k: string) => (k in dados ? dados[k] : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
    dados,
  };
}

const storageQuebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("bloqueado");
  },
};

describe("preferência da barra lateral", () => {
  it("começa expandida quando nada foi gravado", () => {
    expect(lerRecolhida(storageFalso())).toBe(false);
  });

  it("lê a preferência gravada", () => {
    expect(lerRecolhida(storageFalso({ [CHAVE_BARRA_RECOLHIDA]: "true" }))).toBe(true);
    expect(lerRecolhida(storageFalso({ [CHAVE_BARRA_RECOLHIDA]: "false" }))).toBe(false);
  });

  it("grava e lê de volta", () => {
    const s = storageFalso();
    gravarRecolhida(s, true);
    expect(lerRecolhida(s)).toBe(true);
  });

  it("não quebra sem storage ou com storage bloqueado", () => {
    expect(lerRecolhida(null)).toBe(false);
    expect(lerRecolhida(storageQuebrado)).toBe(false);
    expect(() => gravarRecolhida(storageQuebrado, true)).not.toThrow();
  });
});
