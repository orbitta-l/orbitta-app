import { describe, expect, it } from "vitest";
import { comMissaoEValores, ID_MISSAO_VALORES, type MaterialRh } from "./contexto-rh.ts";
import { validarModeloGerado } from "./dominio/modelo.ts";

const semDocumentos: MaterialRh = {
  documentos: [],
  referencias: [],
  contexto: { documentos: new Map(), codigosCbo: new Set(["2124-05"]), codigosSfia: new Set(["PROG", "COLL"]) },
};

const rubrica = { M1: "Pede ajuda cedo.", M2: "Ajuda colegas.", M3: "Organiza pareamentos.", M4: "Cria a cultura de ajuda." };

describe("empresa com o mínimo: só missão e valores", () => {
  it("vira uma fonte citável mesmo sem nenhum documento enviado", () => {
    const material = comMissaoEValores(semDocumentos, {
      missao: "Formar pessoas que crescem com cada entrega.",
      valores: "Colaboração acima de heroísmo: pedimos ajuda cedo.",
    });
    expect(material.documentos[0].id).toBe(ID_MISSAO_VALORES);

    const resultado = validarModeloGerado(
      {
        resumo: "",
        competencias: [
          {
            nome: "Colaboração",
            tipo: "comportamental",
            categoria: "Comportamentais",
            especializacao: "Relacionamento",
            descricao: "",
            peso: 3,
            justificativa_peso: "valor da empresa",
            fontes: [{ tipo: "documento", referencia: ID_MISSAO_VALORES, trecho: "colaboração acima de heroísmo" }],
            rubrica,
          },
          {
            nome: "Programação",
            tipo: "tecnica",
            categoria: "Desenvolvimento Web",
            especializacao: "Backend Web",
            descricao: "",
            peso: 3,
            justificativa_peso: "atividade central da CBO",
            fontes: [{ tipo: "cbo", referencia: "2124-05", trecho: null }],
            rubrica,
          },
        ],
      },
      material.contexto,
    );
    expect(resultado.ok && resultado.modelo.competencias.length).toBe(2);
  });

  it("sem missão nem valores, não inventa fonte", () => {
    expect(comMissaoEValores(semDocumentos, { missao: null, valores: null })).toBe(semDocumentos);
    expect(comMissaoEValores(semDocumentos, null)).toBe(semDocumentos);
  });
});
