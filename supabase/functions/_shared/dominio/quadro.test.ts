import { describe, expect, it } from "vitest";
import { lerBloco } from "./bloco.ts";
import { textoDoAdf } from "./adf.ts";
import { competenciasDaTecnologia, normalizarTecnologia, type TecnologiaCatalogo } from "./tecnologias.ts";
import { contarImpedimentos, detectarBarreiras } from "./diagnostico.ts";

const BLOCO = `Texto antes do bloco.
--- ORBITTA ---
descrição: testar o carrinho
prioridade: alta
tecnologias: Jest, TypeScript
dificuldade: 4 - não sabia mockar o serviço de pagamento
impedimento externo: nenhum
--- fim ---
Texto depois.`;

describe("leitor do bloco ORBITTA (RF04)", () => {
  it("1. lê um bloco válido", () => {
    const b = lerBloco(BLOCO);
    expect(b.encontrado).toBe(true);
    expect(b.valido).toBe(true);
    expect(b.avisos).toEqual([]);
    expect(b.descricao).toBe("testar o carrinho");
    expect(b.prioridade).toBe("alta");
    expect(b.tecnologias).toEqual(["Jest", "TypeScript"]);
    expect(b.dificuldade).toBe(4);
    expect(b.textoDificuldade).toBe("não sabia mockar o serviço de pagamento");
    expect(b.impedimento).toBe("nenhum");
  });

  it("2. card sem bloco gera aviso, não erro", () => {
    const b = lerBloco("Diminuir o volume de logs em produção.");
    expect(b.encontrado).toBe(false);
    expect(b.valido).toBe(false);
    expect(b.avisos).toEqual(["Card sem bloco ORBITTA."]);
  });

  it("3. linha faltando vira aviso e o resto é lido", () => {
    const b = lerBloco("--- ORBITTA ---\ntecnologias: React\ndificuldade: 2\n--- fim ---");
    expect(b.valido).toBe(false);
    expect(b.tecnologias).toEqual(["React"]);
    expect(b.dificuldade).toBe(2);
    expect(b.avisos).toContain("Falta a linha barreira.");
  });

  it("3b. a linha se chama 'barreira' (ou 'barreira externa'; 'impedimento externo' continua valendo) e aceita 'nenhuma'", () => {
    const novo = lerBloco("--- ORBITTA ---\ntecnologias: Git\ndificuldade: 1\nbarreira: acesso ou permissão\n--- fim ---");
    expect(novo.valido).toBe(true);
    expect(novo.impedimento).toBe("acesso_permissao");
    const antigo = lerBloco("--- ORBITTA ---\ntecnologias: Git\ndificuldade: 1\nbarreira externa: nenhuma\n--- fim ---");
    expect(antigo.valido).toBe(true);
    expect(antigo.impedimento).toBe("nenhum");
  });

  it("4. aceita acentos e maiúsculas trocados e espaços extras", () => {
    const b = lerBloco("---  orbitta ---\nDESCRICAO:  algo \nPrioridade: MEDIA\nTecnologias:  react ;  node.js \nDificuldade:   3\nImpedimento Externo: Dependencia de outro time\n--- FIM ---");
    expect(b.valido).toBe(true);
    expect(b.prioridade).toBe("media");
    expect(b.tecnologias).toEqual(["react", "node.js"]);
    expect(b.impedimento).toBe("dependencia_outro_time");
  });

  it("5. lê 'outro: texto' no impedimento", () => {
    const b = lerBloco("--- ORBITTA ---\ntecnologias: Git\ndificuldade: 1\nimpedimento externo: outro: VPN instável\n--- fim ---");
    expect(b.impedimento).toBe("outro");
    expect(b.impedimentoOutro).toBe("VPN instável");
    expect(b.valido).toBe(true);
  });

  it("6. lê duas ajudas", () => {
    const b = lerBloco("--- ORBITTA ---\ntecnologias: Jest\ndificuldade: 2\nimpedimento externo: nenhum\najuda: @maria, @joao\n--- fim ---");
    expect(b.ajudas).toEqual(["maria", "joao"]);
    expect(b.valido).toBe(true);
  });

  it("7. dificuldade em texto vira aviso", () => {
    const b = lerBloco("--- ORBITTA ---\ntecnologias: Node.js\ndificuldade: média\nimpedimento externo: nenhum\n--- fim ---");
    expect(b.dificuldade).toBeNull();
    expect(b.avisos).toContain("A dificuldade precisa ser um número de 1 a 5.");
  });

  it("8. sem a linha de fim, lê até o fim do texto e avisa", () => {
    const b = lerBloco("--- ORBITTA ---\ntecnologias: React\ndificuldade: 1");
    expect(b.tecnologias).toEqual(["React"]);
    expect(b.avisos).toContain("Falta a linha de fim do bloco.");
  });

  it("9. aceita travessão no lugar de --- (Jira troca os traços)", () => {
    const b = lerBloco("— ORBITTA —\ntecnologias: Docker\ndificuldade: 5 – a imagem não subia\nimpedimento externo: acesso ou permissão\n— fim —");
    expect(b.valido).toBe(true);
    expect(b.dificuldade).toBe(5);
    expect(b.textoDificuldade).toBe("a imagem não subia");
    expect(b.impedimento).toBe("acesso_permissao");
  });

  it("10. aceita a linha horizontal do editor do Jira antes e depois do título", () => {
    const b = lerBloco("---\nORBITTA\n---\ntecnologias: Figma\ndificuldade: 3\nimpedimento externo: nenhum\n---\nfim\n---");
    expect(b.valido).toBe(true);
    expect(b.tecnologias).toEqual(["Figma"]);
  });

  it("11. barreira fora da lista vira aviso", () => {
    const b = lerBloco("--- ORBITTA ---\ntecnologias: Git\ndificuldade: 1\nimpedimento externo: chuva\n--- fim ---");
    expect(b.impedimento).toBeNull();
    expect(b.avisos).toContain("Barreira fora da lista.");
  });

  it("12. sem tecnologias vira aviso", () => {
    const b = lerBloco("--- ORBITTA ---\ndificuldade: 2\nimpedimento externo: nenhum\n--- fim ---");
    expect(b.avisos).toContain("Falta a linha tecnologias.");
  });
});

describe("texto da descrição no formato do Jira (ADF)", () => {
  it("junta parágrafos, quebras e linhas horizontais", () => {
    const adf = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "— ORBITTA —" }, { type: "hardBreak" }, { type: "text", text: "dificuldade: 2" }] },
        { type: "rule" },
        { type: "paragraph", content: [{ type: "text", text: "fim" }] },
      ],
    };
    expect(textoDoAdf(adf)).toBe("— ORBITTA —\ndificuldade: 2\n---\nfim");
  });

  it("devolve texto simples como está e vazio para nada", () => {
    expect(textoDoAdf("linha")).toBe("linha");
    expect(textoDoAdf(null)).toBe("");
  });
});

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
