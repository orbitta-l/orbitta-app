import { describe, expect, it } from "vitest";
import { contraste, TOKENS_ESCURO } from "./contraste";

describe("contraste (WCAG)", () => {
  it("calcula os pares conhecidos da identidade visual", () => {
    expect(contraste("0 0% 100%", "0 0% 0%")).toBeCloseTo(21, 0);
    expect(contraste("0 0% 100%", "227 60% 9%")).toBeGreaterThan(18);
  });

  it("no tema escuro, todo texto tem 4,5:1 ou mais sobre o fundo e o cartão", () => {
    const t = TOKENS_ESCURO;
    const pares: [string, string, string][] = [
      ["texto / fundo", t.foreground, t.background],
      ["texto / cartão", t.foreground, t.card],
      ["texto suave / fundo", t.mutedForeground, t.background],
      ["texto suave / cartão", t.mutedForeground, t.card],
      ["texto suave / superfície", t.mutedForeground, t.muted],
      ["link azul / cartão", t.primary, t.card],
      ["link azul / fundo", t.primary, t.background],
      ["texto do botão / botão", t.primaryForeground, t.primary],
    ];
    for (const [nome, texto, fundo] of pares) expect(contraste(texto, fundo), nome).toBeGreaterThanOrEqual(4.5);
  });
});
