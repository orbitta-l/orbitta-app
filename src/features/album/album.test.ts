import { describe, expect, it } from "vitest";
import { filtrarAlbum, opcoesDoAlbum, paraFigurinha } from "./album";

const linhas = [
  {
    pessoa_id: "z", nome: "Zé Lima", cargo: "Dev I", guardada: false,
    conquistas: { competencias: [{ nome: "Testes automatizados", categoria: "Qualidade", especializacao: "Testes" }], etapas: ["Jest"], desafios_superados: [] },
    // Campos que nunca podem chegar à figurinha, mesmo se vierem por engano.
    maturidade: "M3", prontidao_pct: 80, dificuldade: 5,
  },
  {
    pessoa_id: "a", nome: "Ana Ribeiro", cargo: "Estagiário", guardada: true,
    conquistas: {
      competencias: [
        { nome: "Containers e orquestração", categoria: "Infraestrutura", especializacao: "DevOps" },
        { nome: "Desenvolvimento front-end", categoria: "Programação", especializacao: "Web" },
        { nome: "Versionamento", categoria: "Programação", especializacao: "Ferramentas" },
        { nome: "Comunicação", categoria: "Comportamento", especializacao: null },
      ],
      etapas: ["Docker"],
      desafios_superados: ["Docker"],
    },
  },
];

describe("figurinha (RF29, regra 25)", () => {
  it("só conquistas: nunca maturidade, prontidão, dificuldade ou desafio aberto", () => {
    const f = paraFigurinha(linhas[0]);
    const texto = JSON.stringify(f);
    expect(texto).not.toMatch(/maturidade|prontidao|dificuldade|M3|80/);
    expect(f.destaques).toEqual(["Testes automatizados"]);
  });

  it("leva o caminho da foto de perfil, ou null", () => {
    expect(paraFigurinha({ ...linhas[0], foto_path: "e1/p1.webp" }).fotoPath).toBe("e1/p1.webp");
    expect(paraFigurinha(linhas[0]).fotoPath).toBeNull();
  });

  it("3 competências de destaque", () => {
    expect(paraFigurinha(linhas[1]).destaques).toEqual(["Containers e orquestração", "Desenvolvimento front-end", "Versionamento"]);
  });
});

describe("álbum (RF30)", () => {
  const figurinhas = linhas.map(paraFigurinha);

  it("em ordem alfabética", () => {
    expect(filtrarAlbum(figurinhas, {}).map((f) => f.nome)).toEqual(["Ana Ribeiro", "Zé Lima"]);
  });

  it("busca por competência comprovada, sem acento nem maiúsculas", () => {
    expect(filtrarAlbum(figurinhas, { busca: "CONTAINER" }).map((f) => f.nome)).toEqual(["Ana Ribeiro"]);
    expect(filtrarAlbum(figurinhas, { busca: "testes" }).map((f) => f.nome)).toEqual(["Zé Lima"]);
  });

  it("filtra por categoria e especialização", () => {
    expect(filtrarAlbum(figurinhas, { categoria: "Qualidade" }).map((f) => f.nome)).toEqual(["Zé Lima"]);
    expect(filtrarAlbum(figurinhas, { especializacao: "DevOps" }).map((f) => f.nome)).toEqual(["Ana Ribeiro"]);
  });

  it("opções de filtro a partir das conquistas", () => {
    expect(opcoesDoAlbum(figurinhas).categorias).toEqual(["Comportamento", "Infraestrutura", "Programação", "Qualidade"]);
  });
});
