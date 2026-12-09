import { describe, expect, it } from "vitest";
import { competenciasDaTecnologia, normalizarTecnologia, type TecnologiaCatalogo } from "./tecnologias.ts";
import { contarImpedimentos, detectarBarreiras } from "./diagnostico.ts";

const CATALOGO: TecnologiaCatalogo[] = [
  { nome: "React", apelidos: ["reactjs", "react.js"], palavras_competencia: ["programacao", "frontend"] },
  { nome: "Node.js", apelidos: ["node", "nodejs"], palavras_competencia: ["programacao", "backend"] },
  { nome: "Jest", apelidos: [], palavras_competencia: ["teste"] },
  { nome: "Git", apelidos: [], palavras_competencia: ["versionamento"] },
];

describe("tecnologias", () => {
  it("normaliza pelos apelidos", () => {
    expect(normalizarTecnologia("reactjs", CATALOGO)).toEqual({ nome: "React", conhecida: true });
    expect(normalizarTecnologia("React.js", CATALOGO)).toEqual({ nome: "React", conhecida: true });
    expect(normalizarTecnologia(" NODE ", CATALOGO)).toEqual({ nome: "Node.js", conhecida: true });
  });

  it("guarda a tecnologia desconhecida com o nome escrito", () => {
    expect(normalizarTecnologia("Kotlin", CATALOGO)).toEqual({ nome: "Kotlin", conhecida: false });
  });

  it("liga a tecnologia às competências do modelo pelo nome", () => {
    const competencias = [
      { id: "c1", nome: "Programação e desenvolvimento de software" },
      { id: "c2", nome: "Testes funcionais de software" },
      { id: "c3", nome: "Gestão de configuração e versionamento" },
    ];
    expect(competenciasDaTecnologia(CATALOGO[2], competencias)).toEqual(["c2"]);
    expect(competenciasDaTecnologia(CATALOGO[0], competencias)).toEqual(["c1"]);
    expect(competenciasDaTecnologia({ nome: "Figma", apelidos: [], palavras_competencia: ["design"] }, competencias)).toEqual([]);
  });

  it("prefere a competência mais específica: nome, depois especialização, depois categoria", () => {
    const competencias = [
      { id: "auth", nome: "Autenticação", especializacao: "Backend", categoria: "Desenvolvimento Web" },
      { id: "rest", nome: "APIs REST", especializacao: "Backend", categoria: "Desenvolvimento Web" },
      { id: "comp", nome: "Componentes React", especializacao: "Frontend", categoria: "Desenvolvimento Web" },
      { id: "css", nome: "HTML e CSS", especializacao: "Frontend", categoria: "Desenvolvimento Web" },
    ];
    expect(competenciasDaTecnologia(CATALOGO[0], competencias)).toEqual(["comp"]);
    expect(competenciasDaTecnologia(CATALOGO[1], competencias)).toEqual(["auth", "rest"]);
  });
});

const dia = (n: number) => new Date(Date.UTC(2026, 11, n));

describe("barreiras (RF14)", () => {
  it("individual: dificuldade 4 ou 5 na mesma tecnologia em 2 cards dentro de 30 dias", () => {
    const { individuais } = detectarBarreiras([
      { pessoaId: "ana", tecnologia: "Docker", dificuldade: 4, data: dia(1) },
      { pessoaId: "ana", tecnologia: "Docker", dificuldade: 5, data: dia(3) },
      { pessoaId: "ana", tecnologia: "React", dificuldade: 5, data: dia(3) },
      { pessoaId: "gabriel", tecnologia: "PostgreSQL", dificuldade: 4, data: dia(2) },
      { pessoaId: "gabriel", tecnologia: "PostgreSQL", dificuldade: 3, data: dia(2) },
    ]);
    expect(individuais).toEqual([{ pessoaId: "ana", tecnologia: "Docker" }]);
  });

  it("cards difíceis afastados mais que D dias não formam barreira", () => {
    const { individuais } = detectarBarreiras([
      { pessoaId: "ana", tecnologia: "Docker", dificuldade: 4, data: new Date(Date.UTC(2026, 0, 1)) },
      { pessoaId: "ana", tecnologia: "Docker", dificuldade: 4, data: new Date(Date.UTC(2026, 5, 1)) },
    ]);
    expect(individuais).toEqual([]);
  });

  it("do time: a mesma barreira em 2 pessoas", () => {
    const { doTime } = detectarBarreiras([
      { pessoaId: "bruno", tecnologia: "Jest", dificuldade: 4, data: dia(1) },
      { pessoaId: "bruno", tecnologia: "Jest", dificuldade: 5, data: dia(2) },
      { pessoaId: "diego", tecnologia: "Jest", dificuldade: 4, data: dia(1) },
      { pessoaId: "diego", tecnologia: "Jest", dificuldade: 4, data: dia(4) },
      { pessoaId: "ana", tecnologia: "Docker", dificuldade: 4, data: dia(1) },
      { pessoaId: "ana", tecnologia: "Docker", dificuldade: 4, data: dia(1) },
    ]);
    expect(doTime).toEqual([{ tecnologia: "Jest", pessoas: 2 }]);
  });
});

describe("impedimentos (RF15)", () => {
  it("conta por categoria, sem contar 'nenhum'", () => {
    expect(
      contarImpedimentos([
        { impedimento: "nenhum" },
        { impedimento: "acesso_permissao" },
        { impedimento: "acesso_permissao" },
        { impedimento: "cliente_fornecedor" },
        { impedimento: null },
      ]),
    ).toEqual({ acesso_permissao: 2, cliente_fornecedor: 1 });
  });
});
