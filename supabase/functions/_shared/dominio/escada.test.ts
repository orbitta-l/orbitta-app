import { describe, expect, it } from "vitest";
import { COMPORTAMENTOS_SFIA, validarEscadaGerada, validarPerfilGerado } from "./escada.ts";
import type { ContextoFontes } from "./fontes.ts";

const CONTEXTO: ContextoFontes = { documentos: new Map(), codigosCbo: new Set(["2124-05"]), codigosSfia: new Set(["PROG", "LEAD"]) };
const CARGOS_RH = [
  { nome: "Dev I", nivel_ordem: 1 },
  { nome: "Dev II", nivel_ordem: 2 },
];
const sfia = [{ tipo: "sfia" as const, referencia: "LEAD", trecho: null }];
const gradeDe = (degraus: string[]) => COMPORTAMENTOS_SFIA.map((c) => ({ codigo: c.codigo, pesos: degraus.map(() => 2) }));
const degrau = (nome: string, sfia_nivel: number, fontes = sfia) => ({ nome, descricao: "", sfia_nivel, nivel_tecnico_esperado: "M2", justificativa: "", fontes });

describe("escada de carreira", () => {
  it("mantém os cargos do RH e aceita degrau sugerido pela IA com fonte", () => {
    const r = validarEscadaGerada(
      { resumo: "", degraus: [degrau("dev i", 2), degrau("Dev II", 3), degrau("Especialista I", 4)], comportamentos: gradeDe(["Dev I", "Dev II", "Especialista I"]) },
      CARGOS_RH,
      CONTEXTO,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor.degraus.map((d) => [d.nome, d.criado_por])).toEqual([["Dev I", "rh"], ["Dev II", "rh"], ["Especialista I", "ia"]]);
  });

  it("recusa escada que deixa de fora um cargo do RH ou tem grade incompleta", () => {
    const semCargo = validarEscadaGerada({ resumo: "", degraus: [degrau("Dev I", 2)], comportamentos: gradeDe(["Dev I"]) }, CARGOS_RH, CONTEXTO);
    expect(semCargo.ok).toBe(false);
    const semGrade = validarEscadaGerada({ resumo: "", degraus: [degrau("Dev I", 2), degrau("Dev II", 3)], comportamentos: gradeDe(["Dev I"]) }, CARGOS_RH, CONTEXTO);
    expect(semGrade.ok).toBe(false);
  });

  it("perfil técnico descarta competência sem fonte válida", () => {
    const rubrica = { M1: "a", M2: "b", M3: "c", M4: "d" };
    const r = validarPerfilGerado(
      {
        resumo: "",
        competencias: [
          { nome: "APIs REST", especializacao: "Backend", descricao: "", peso: 4, justificativa_peso: "", fontes: [{ tipo: "sfia", referencia: "PROG", trecho: null }], rubrica },
          { nome: "Inventada", especializacao: "Backend", descricao: "", peso: 2, justificativa_peso: "", fontes: [{ tipo: "sfia", referencia: "XXXX", trecho: null }], rubrica },
        ],
      },
      CONTEXTO,
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.valor.competencias.map((c) => c.nome)).toEqual(["APIs REST"]);
  });
});
