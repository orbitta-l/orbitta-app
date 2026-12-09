import { describe, expect, it } from "vitest";
import { comprovarPorCard, montarTrilha, type ConteudoCatalogo, type EntradaTrilha } from "./trilha.ts";

const dia = (n: number) => new Date(2026, 11, n);
const conteudos: ConteudoCatalogo[] = [
  { id: "c-base", tecnologia: "Docker", titulo: "Get started", fornecedor: "Docs", trecho: null, daEmpresa: false, preferido: false },
  { id: "c-rh", tecnologia: "docker", titulo: "Curso interno", fornecedor: "Academia", trecho: null, daEmpresa: true, preferido: true },
];
const vazia: EntradaTrilha = { barreiras: [], usoNoTime: [], dominadas: [], interesses: [], etapas: [], conteudos };

describe("trilha", () => {
  it("barreira vem primeiro, com o conteúdo preferido do RH, e a trilha para em 3 etapas com no máximo 1 interesse", () => {
    const novas = montarTrilha({
      ...vazia,
      barreiras: [{ id: "b1", tecnologia: "Docker", tema: "volumes no compose", detectadaEm: dia(1) }],
      usoNoTime: [{ tecnologia: "Jest", cards: 5 }, { tecnologia: "React", cards: 4 }, { tecnologia: "Git", cards: 1 }],
      interesses: ["Python", "Rust"],
    });
    expect(novas.map((n) => [n.origem, n.tecnologia])).toEqual([["barreira", "Docker"], ["necessidade", "Jest"], ["necessidade", "React"]]);
    expect(novas[0].conteudoId).toBe("c-rh");
    expect(novas[0].objetivo).toContain("volumes no compose");

    const comUmaVaga = montarTrilha({ ...vazia, interesses: ["Python", "Rust"] });
    expect(comUmaVaga.map((n) => n.tecnologia)).toEqual(["Python"]);
  });

  it("card mais novo, da mesma tecnologia e com dificuldade até 3 comprova a etapa; dificuldade alta ou card antigo não", () => {
    const etapa = { id: "e1", pessoaId: "ana", tecnologia: "Docker", origem: "barreira" as const, status: "ativa" as const, barreiraId: "b1", criadaEm: dia(5) };
    const cards = [
      { cardId: "antigo", pessoaId: "ana", tecnologias: ["Docker"], dificuldade: 2, data: dia(3) },
      { cardId: "dificil", pessoaId: "ana", tecnologias: ["Docker"], dificuldade: 4, data: dia(6) },
      { cardId: "outra", pessoaId: "bruno", tecnologias: ["Docker"], dificuldade: 2, data: dia(6) },
    ];
    expect(comprovarPorCard([etapa], cards)).toEqual([]);
    expect(comprovarPorCard([etapa], [...cards, { cardId: "prova", pessoaId: "ana", tecnologias: ["docker"], dificuldade: 2, data: dia(7) }]))
      .toEqual([{ etapaId: "e1", cardId: "prova" }]);
  });
});
