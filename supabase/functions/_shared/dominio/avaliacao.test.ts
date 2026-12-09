import { describe, expect, it } from "vitest";
import { calcularMaturidade, type CompetenciaModelo, type EvidenciaEntrada } from "./maturidade.ts";
import { REGUA_GENERICA, reguaDe, validarDeclaracoes } from "./autoavaliacao.ts";

const MODELO: CompetenciaModelo[] = [
  { id: "prog", nome: "Programação", tipo: "tecnica", peso: 3 },
  { id: "test", nome: "Testes", tipo: "tecnica", peso: 3 },
  { id: "git", nome: "Versionamento", tipo: "tecnica", peso: 2 },
  { id: "colab", nome: "Colaboração", tipo: "comportamental", peso: 3 },
  { id: "comun", nome: "Comunicação", tipo: "comportamental", peso: 2 },
];

let n = 0;
const ev = (competenciaId: string, tipo: EvidenciaEntrada["tipo"], nivel: EvidenciaEntrada["nivel"] = null, dificuldade?: number): EvidenciaEntrada => ({
  id: `e${++n}`,
  competenciaId,
  tipo,
  nivel,
  dificuldade,
});

describe("maturidade e prontidão (RF12, regra 10)", () => {
  it("só autoavaliação: nunca sobe nível sozinha, fica em formação", () => {
    const r = calcularMaturidade(MODELO, [ev("prog", "autoavaliacao", "M4"), ev("colab", "autoavaliacao", "M4")]);
    expect(r.nivel).toBe("em_formacao");
    expect(r.nivelTecnico).toBe("em_formacao");
    expect(r.porCompetencia.find((c) => c.competenciaId === "prog")).toMatchObject({ situacao: "em_formacao", nivel: null });
  });

  it("sem evidência técnica, a parte técnica fica em formação, nunca M1", () => {
    const r = calcularMaturidade(MODELO, [ev("colab", "avaliacao_comportamental", "M3"), ev("comun", "avaliacao_comportamental", "M2")]);
    expect(r.nivelTecnico).toBe("em_formacao");
    // colab (peso 3) em M3 é 60% do peso observado: o comportamental fica em M3.
    expect(r.nivelComportamental).toBe("M3");
  });

  it("competência sem oportunidade fica 'não observada' e não pesa contra", () => {
    const r = calcularMaturidade(MODELO, [ev("prog", "card"), ev("prog", "card"), ev("prog", "card")]);
    expect(r.porCompetencia.find((c) => c.competenciaId === "git")).toMatchObject({ situacao: "nao_observada", nivel: null });
    expect(r.nivelTecnico).toBe("M2");
  });

  it("pouca evidência: um card só deixa a competência em formação", () => {
    const r = calcularMaturidade(MODELO, [ev("test", "card")]);
    expect(r.porCompetencia.find((c) => c.competenciaId === "test")?.situacao).toBe("em_formacao");
  });

  it("dificuldade alta nunca reduz nível", () => {
    const base = [ev("prog", "card", null, 2), ev("prog", "card", null, 1), ev("prog", "card", null, 2)];
    const antes = calcularMaturidade(MODELO, base);
    const depois = calcularMaturidade(MODELO, [...base, ev("prog", "card", null, 5), ev("prog", "card", null, 5)]);
    const ordem = ["em_formacao", "M1", "M2", "M3", "M4"];
    expect(ordem.indexOf(depois.nivelTecnico)).toBeGreaterThanOrEqual(ordem.indexOf(antes.nivelTecnico));
    const nivelProg = (r: typeof antes) => ordem.indexOf(r.porCompetencia.find((c) => c.competenciaId === "prog")!.nivel ?? "em_formacao");
    expect(nivelProg(depois)).toBeGreaterThanOrEqual(nivelProg(antes));
  });

  it("o nível dado pelo líder na avaliação comportamental vale para a competência", () => {
    const r = calcularMaturidade(MODELO, [ev("colab", "avaliacao_comportamental", "M3")]);
    expect(r.porCompetencia.find((c) => c.competenciaId === "colab")).toMatchObject({ situacao: "demonstrada", nivel: "M3" });
  });

  it("cada competência mostra as evidências que a compõem", () => {
    const a = ev("prog", "card");
    const b = ev("prog", "card");
    const r = calcularMaturidade(MODELO, [a, b]);
    expect(r.porCompetencia.find((c) => c.competenciaId === "prog")?.evidencias).toEqual([a.id, b.id]);
  });

  it("prontidão: parte das competências observadas que já está no próximo nível, pelo peso", () => {
    const r = calcularMaturidade(MODELO, [
      ev("colab", "avaliacao_comportamental", "M2"),
      ev("comun", "avaliacao_comportamental", "M3"),
    ]);
    // colab (peso 3) em M2, comun (peso 2) em M3: nível M2 (100% em M2 ou mais); 2 de 5 do peso já em M3.
    expect(r.nivel).toBe("M2");
    expect(r.prontidaoPct).toBe(40);
  });

  it("evidência de competência fora do modelo é ignorada", () => {
    const r = calcularMaturidade(MODELO, [ev("outra", "card"), ev("outra", "card")]);
    expect(r.porCompetencia.every((c) => c.situacao === "nao_observada")).toBe(true);
  });
});

describe("autoavaliação técnica (RF07)", () => {
  it("declara um nível ou 'não conheço' por competência; ignora competência desconhecida e repetida", () => {
    const r = validarDeclaracoes(
      [
        { competencia_id: "test", nivel: "M2" },
        { competencia_id: "prog", nivel: null },
        { competencia_id: "test", nivel: "M4" },
        { competencia_id: "fora", nivel: "M3" },
        { competencia_id: "git", nivel: "M9" },
      ],
      new Set(["prog", "test", "git"]),
      ["prog", "test", "git"],
    );
    expect(r.declaracoes).toEqual([{ competenciaId: "test", nivel: "M2" }, { competenciaId: "prog", nivel: null }]);
    expect(r.faltam).toEqual(["git"]);
  });

  it("usa a primeira régua completa; sem nenhuma, a régua genérica", () => {
    const completa = { M1: "a", M2: "b", M3: "c", M4: "d" };
    expect(reguaDe({ M1: "x" }, completa)).toEqual(completa);
    expect(reguaDe(null, undefined)).toEqual(REGUA_GENERICA);
  });
});
