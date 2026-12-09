import { describe, expect, it } from "vitest";
import { SUGESTOES, saudacao, trocasParaEnviar } from "./copiloto";

describe("saudação do Início", () => {
  it("muda pelo horário local", () => {
    expect(saudacao(new Date(2026, 11, 9, 8, 0), "Helena Prado")).toBe("Bom dia, Helena");
    expect(saudacao(new Date(2026, 11, 9, 12, 0), "Helena Prado")).toBe("Boa tarde, Helena");
    expect(saudacao(new Date(2026, 11, 9, 18, 30), "Helena Prado")).toBe("Boa noite, Helena");
    expect(saudacao(new Date(2026, 11, 9, 3, 0), "Helena Prado")).toBe("Boa noite, Helena");
  });

  it("sem nome, só a saudação", () => {
    expect(saudacao(new Date(2026, 11, 9, 9, 0), "")).toBe("Bom dia");
  });
});

describe("conversa", () => {
  it("manda ao backend no máximo as 3 últimas trocas", () => {
    const conversa = Array.from({ length: 5 }, (_, i) => ({ pergunta: `p${i}`, resposta: `r${i}` }));
    expect(trocasParaEnviar(conversa).map((t) => t.pergunta)).toEqual(["p2", "p3", "p4"]);
  });

  it("sugestões do Início, sem emojis", () => {
    expect(SUGESTOES).toEqual([
      "Quem pode ajudar em testes?",
      "Quais desafios o time tem agora?",
      "Onde o time está travado por barreiras?",
      "Quem está com avaliação pendente?",
    ]);
    expect(SUGESTOES.join(" ")).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
