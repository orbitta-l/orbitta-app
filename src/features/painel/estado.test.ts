import { describe, expect, it } from "vitest";
import { paletaGrafico } from "./estado";
import { contraste, TOKENS_ESCURO } from "@/shared/ui/contraste";

const hexParaHsl = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${Math.round((h * 60 + 360) % 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

describe("paletaGrafico no tema escuro", () => {
  it("as séries continuam as mesmas, e grade e textos mudam para o fundo noite", () => {
    const claro = paletaGrafico("ativo");
    const escuro = paletaGrafico("ativo", true);
    expect(escuro.serie1).toBe(claro.serie1);
    expect(escuro.serie2).toBe(claro.serie2);
    expect(escuro.grade).not.toBe(claro.grade);
    expect(escuro.escala).toEqual(["#0546B9", "#2B69DE", "#508DFF", "#8BB4FE", "#CEDFFD"]);
  });

  it("textos dos eixos legíveis no cartão escuro (4,5:1 ou mais)", () => {
    for (const estado of ["ativo", "inativo"] as const) {
      const p = paletaGrafico(estado, true);
      expect(contraste(hexParaHsl(p.texto), TOKENS_ESCURO.card)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(hexParaHsl(p.textoSuave), TOKENS_ESCURO.card)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
