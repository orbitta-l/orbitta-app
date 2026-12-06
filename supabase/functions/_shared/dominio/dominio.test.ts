import { describe, expect, it } from "vitest";
import { removerEmojis, trechoExiste } from "./texto.ts";
import { type ContextoFontes } from "./fontes.ts";
import { validarModeloGerado } from "./modelo.ts";
import { validarProposta } from "./documentos.ts";
import { gerarSenhaTemporaria } from "./senha.ts";

const DOC_ID = "doc-1";
const contexto: ContextoFontes = {
  documentos: new Map([
    [
      DOC_ID,
      "Nossa missão é formar pessoas. Cargo: Desenvolvedor Júnior. Ele escreve testes automatizados " +
        "e participa das revisões de código. Valorizamos colaboração e transparência.",
    ],
  ]),
  codigosCbo: new Set(["2124-05", "3171-10"]),
  codigosSfia: new Set(["PROG", "TEST", "COLL"]),
};

const rubrica = { M1: "Segue exemplos.", M2: "Faz sozinho.", M3: "Orienta colegas.", M4: "Define o padrão do time." };

function competencia(nome: string, extra: Record<string, unknown> = {}) {
  return {
    nome,
    tipo: "tecnica",
    categoria: "Engenharia de Software",
    especializacao: "Práticas de Desenvolvimento",
    descricao: "descrição",
    peso: 2,
    justificativa_peso: "citada na descrição do cargo",
    fontes: [{ tipo: "sfia", referencia: "PROG", trecho: null }],
    rubrica,
    ...extra,
  };
}

describe("texto", () => {
  it("remove emojis de todas as strings", () => {
    expect(removerEmojis({ a: "Ótimo \u{1F680} trabalho", b: ["ok ✅"] })).toEqual({ a: "Ótimo trabalho", b: ["ok"] });
  });

  it("acha o trecho ignorando acentos, caixa e espaços", () => {
    expect(trechoExiste("Escreve   TESTES automatizados", "escreve testes automatizados")).toBe(true);
    expect(trechoExiste("Escreve testes", "escreve testes de carga")).toBe(false);
  });

  it("não aceita trechos curtos demais para comprovar algo", () => {
    expect(trechoExiste("cargo de dev", "dev")).toBe(false);
  });
});

describe("validarModeloGerado", () => {
  it("aceita competência com fonte SFIA e trecho de documento reais", () => {
    const resultado = validarModeloGerado(
      {
        resumo: "Desenvolvedor júnior",
        competencias: [
          competencia("Testes automatizados", {
            fontes: [{ tipo: "documento", referencia: DOC_ID, trecho: "escreve testes automatizados" }],
          }),
          competencia("Colaboração", { tipo: "comportamental", fontes: [{ tipo: "sfia", referencia: "COLL", trecho: null }] }),
        ],
      },
      contexto,
    );
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.modelo.competencias).toHaveLength(2);
  });

  it("descarta competência sem fonte real e avisa", () => {
    const resultado = validarModeloGerado(
      {
        resumo: "",
        competencias: [
          competencia("Programação"),
          competencia("Kubernetes", { fontes: [{ tipo: "sfia", referencia: "XXXX", trecho: null }] }),
          competencia("Inventada", { fontes: [{ tipo: "documento", referencia: DOC_ID, trecho: "texto que não está no documento" }] }),
        ],
      },
      contexto,
    );
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.modelo.competencias.map((c) => c.nome)).toEqual(["Programação"]);
      expect(resultado.avisos.join(" ")).toContain("Kubernetes descartada");
      expect(resultado.avisos.join(" ")).toContain("Inventada descartada");
    }
  });

  it("rejeita o modelo se nenhuma competência tiver fonte", () => {
    const resultado = validarModeloGerado(
      { resumo: "", competencias: [competencia("X", { fontes: [] })] },
      contexto,
    );
    expect(resultado.ok).toBe(false);
  });

  it("rejeita competência sem categoria ou especialização (hierarquia obrigatória)", () => {
    expect(validarModeloGerado({ resumo: "", competencias: [competencia("A", { categoria: "" })] }, contexto).ok).toBe(false);
    expect(validarModeloGerado({ resumo: "", competencias: [competencia("B", { especializacao: " " })] }, contexto).ok).toBe(false);
  });

  it("rejeita peso fora de 1 a 3 e rubrica incompleta", () => {
    expect(validarModeloGerado({ resumo: "", competencias: [competencia("A", { peso: 5 })] }, contexto).ok).toBe(false);
    expect(
      validarModeloGerado({ resumo: "", competencias: [competencia("B", { rubrica: { ...rubrica, M4: " " } })] }, contexto).ok,
    ).toBe(false);
  });

  it("não deixa a IA usar a fonte manual do RH", () => {
    const resultado = validarModeloGerado(
      { resumo: "", competencias: [competencia("A", { fontes: [{ tipo: "rh", referencia: "rh", trecho: null }] })] },
      contexto,
    );
    expect(resultado.ok).toBe(false);
  });

  it("descarta competências repetidas, mesmo com acento ou caixa diferentes", () => {
    const resultado = validarModeloGerado(
      { resumo: "", competencias: [competencia("Programação"), competencia("programacao")] },
      contexto,
    );
    expect(resultado.ok && resultado.modelo.competencias.length).toBe(1);
  });
});

describe("validarProposta", () => {
  it("mantém só cargos e textos encontrados nos documentos", () => {
    const { proposta, avisos } = validarProposta(
      {
        missao: { texto: "Formar pessoas", fontes: [{ tipo: "documento", referencia: DOC_ID, trecho: "nossa missão é formar pessoas" }] },
        valores: { texto: "Inventado", fontes: [{ tipo: "documento", referencia: DOC_ID, trecho: "valorizamos lucro acima de tudo" }] },
        cargos: [
          { nome: "Desenvolvedor Júnior", nivel_ordem: 2, area: "Tecnologia", cbo_codigo: "2124-05", descricao: "",
            fontes: [{ tipo: "documento", referencia: DOC_ID, trecho: "Cargo: Desenvolvedor Júnior" }] },
          { nome: "Arquiteto", nivel_ordem: 5, area: null, cbo_codigo: null, descricao: "", fontes: [] },
        ],
      },
      contexto,
    );
    expect(proposta.missao?.texto).toBe("Formar pessoas");
    expect(proposta.valores).toBeNull();
    expect(proposta.cargos.map((c) => c.nome)).toEqual(["Desenvolvedor Júnior"]);
    expect(avisos.length).toBe(2);
  });

  it("tira CBO que não está nas referências", () => {
    const { proposta, avisos } = validarProposta(
      {
        missao: null,
        valores: null,
        cargos: [{ nome: "Desenvolvedor Júnior", nivel_ordem: 1, area: null, cbo_codigo: "9999-99", descricao: "",
          fontes: [{ tipo: "documento", referencia: DOC_ID, trecho: "Cargo: Desenvolvedor Júnior" }] }],
      },
      contexto,
    );
    expect(proposta.cargos[0].cbo_codigo).toBeNull();
    expect(avisos[0]).toContain("9999-99");
  });
});

describe("gerarSenhaTemporaria", () => {
  it("tem o tamanho pedido e todas as classes de caractere", () => {
    for (let i = 0; i < 50; i++) {
      const senha = gerarSenhaTemporaria(14);
      expect(senha).toHaveLength(14);
      expect(senha).toMatch(/[a-z]/);
      expect(senha).toMatch(/[A-Z]/);
      expect(senha).toMatch(/[0-9]/);
      expect(senha).toMatch(/[^A-Za-z0-9]/);
    }
  });

  it("não gera senhas iguais em sequência", () => {
    expect(gerarSenhaTemporaria()).not.toBe(gerarSenhaTemporaria());
  });
});
