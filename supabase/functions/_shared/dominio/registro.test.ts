import { describe, expect, it } from "vitest";
import {
  CAMPOS_DO_CARD,
  cardDoJira,
  competenciaDeColaboracao,
  evidenciasDoRegistro,
  fecharPeriodoNaConclusao,
  linhaDoRegistro,
  mensagemFinal,
  periodoDaBarreira,
  podeRegistrar,
  statusDoJira,
  tempoTravadoMs,
  validarEntrada,
} from "./registro.ts";
import { calcularMaturidade, type EvidenciaEntrada } from "./maturidade.ts";
import type { TecnologiaCatalogo } from "./tecnologias.ts";

const CATALOGO: TecnologiaCatalogo[] = [
  { nome: "Docker", apelidos: ["docker compose"], palavras_competencia: ["docker", "container"] },
  { nome: "React", apelidos: ["reactjs", "react.js"], palavras_competencia: ["react", "front-end"] },
];

const ANA = "pessoa-ana";
const BRUNO = "pessoa-bruno";
const CARLA = "pessoa-carla";
const CARD = { id: "card-1", url: "https://vega.atlassian.net/browse/VEGA-7", chave: "VEGA-7" };
const AGORA = new Date("2026-12-09T15:00:00Z");

describe("sincronização: só chave, título, responsável e status (RF03)", () => {
  it("não pede a descrição do card ao Jira", () => {
    expect(CAMPOS_DO_CARD.split(",")).not.toContain("description");
    expect(CAMPOS_DO_CARD.split(",")).toEqual(expect.arrayContaining(["summary", "status", "assignee"]));
  });

  it("mapeia o statusCategory do Jira", () => {
    expect(statusDoJira("new")).toBe("a_fazer");
    expect(statusDoJira("indeterminate")).toBe("em_andamento");
    expect(statusDoJira("done")).toBe("concluido");
    expect(statusDoJira(undefined)).toBe("a_fazer");
  });

  it("grava título, status e data de conclusão, sem a descrição", () => {
    const linha = cardDoJira(
      {
        key: "VEGA-7",
        fields: {
          summary: "Configurar container do banco",
          description: "texto livre que não deve ser guardado",
          status: { statusCategory: { key: "done" } },
          resolutiondate: "2026-12-08T12:00:00.000+0000",
          updated: "2026-12-08T12:05:00.000+0000",
          assignee: { accountId: "acc-ana" },
        },
      },
      { base: "https://vega.atlassian.net", empresaId: "e1", timeId: "t1", responsavelId: ANA },
    );
    expect(linha).toMatchObject({
      chave_externa: "VEGA-7",
      url: "https://vega.atlassian.net/browse/VEGA-7",
      titulo: "Configurar container do banco",
      status: "concluido",
      responsavel_id: ANA,
    });
    expect(new Date(linha.concluido_em!).toISOString()).toBe("2026-12-08T12:00:00.000Z");
    expect(JSON.stringify(linha)).not.toContain("texto livre");
  });

  it("card que não está concluído fica sem data de conclusão", () => {
    const linha = cardDoJira(
      { key: "VEGA-8", fields: { summary: "Tela", status: { statusCategory: { key: "indeterminate" } }, resolutiondate: null } },
      { base: "https://vega.atlassian.net", empresaId: "e1", timeId: "t1", responsavelId: null },
    );
    expect(linha.status).toBe("em_andamento");
    expect(linha.concluido_em).toBeNull();
  });
});

describe("quem pode registrar (RF04)", () => {
  it("o responsável pelo card registra", () => {
    expect(podeRegistrar({ responsavel_id: ANA }, ANA)).toBe(true);
  });

  it("outra pessoa não registra em card que não é dela", () => {
    expect(podeRegistrar({ responsavel_id: ANA }, BRUNO)).toBe(false);
    expect(podeRegistrar({ responsavel_id: null }, BRUNO)).toBe(false);
  });
});

describe("validação do que chega da tela", () => {
  const base = { tecnologias: ["reactjs"], dificuldade: 3, impedimento: "nenhum", ajudas: [] };

  it("aceita o registro mínimo", () => {
    expect(validarEntrada(base, { pessoaId: ANA, colegas: [BRUNO] })).toMatchObject({ dificuldade: 3, impedimento: "nenhum" });
  });

  it("recusa dificuldade fora de 1 a 5 e barreira fora da lista", () => {
    expect(() => validarEntrada({ ...base, dificuldade: 6 }, { pessoaId: ANA, colegas: [] })).toThrow();
    expect(() => validarEntrada({ ...base, dificuldade: 2.5 }, { pessoaId: ANA, colegas: [] })).toThrow();
    expect(() => validarEntrada({ ...base, impedimento: "preguica" }, { pessoaId: ANA, colegas: [] })).toThrow();
  });

  it("'outro' precisa de texto", () => {
    expect(() => validarEntrada({ ...base, impedimento: "outro" }, { pessoaId: ANA, colegas: [] })).toThrow();
    expect(validarEntrada({ ...base, impedimento: "outro", impedimentoOutro: "VPN do cliente" }, { pessoaId: ANA, colegas: [] }).impedimentoOutro).toBe(
      "VPN do cliente",
    );
  });

  it("ajuda só de colegas do time, sem a própria pessoa e sem repetir", () => {
    const entrada = validarEntrada({ ...base, ajudas: [BRUNO, BRUNO, ANA] }, { pessoaId: ANA, colegas: [BRUNO, CARLA] });
    expect(entrada.ajudas).toEqual([BRUNO]);
    expect(() => validarEntrada({ ...base, ajudas: ["alguem-de-fora"] }, { pessoaId: ANA, colegas: [BRUNO] })).toThrow();
  });

  it("precisa de ao menos uma tecnologia", () => {
    expect(() => validarEntrada({ ...base, tecnologias: [] }, { pessoaId: ANA, colegas: [] })).toThrow();
  });
});

describe("linha gravada (minimização)", () => {
  it("o texto bruto da dificuldade não é gravado, só o tema", () => {
    const texto = "não sabia configurar os volumes do compose e travei dois dias";
    const entrada = validarEntrada(
      { tecnologias: ["docker compose"], dificuldade: 5, textoDificuldade: texto, impedimento: "nenhum", ajudas: [] },
      { pessoaId: ANA, colegas: [] },
    );
    const linha = linhaDoRegistro({
      entrada,
      catalogo: CATALOGO,
      tema: "volumes do Docker",
      periodo: periodoDaBarreira(null, "nenhum", AGORA, null),
      card: { id: CARD.id, time_id: "t1", empresa_id: "e1" },
      pessoaId: ANA,
      agora: AGORA,
    });
    expect(JSON.stringify(linha)).not.toContain("configurar os volumes");
    expect(linha.tema_dificuldade).toBe("volumes do Docker");
    expect(linha.tecnologias).toEqual(["Docker"]);
  });

  it("sem dificuldade 4 ou 5, não guarda tema", () => {
    const entrada = validarEntrada({ tecnologias: ["React"], dificuldade: 2, impedimento: "nenhum", ajudas: [] }, { pessoaId: ANA, colegas: [] });
    const linha = linhaDoRegistro({
      entrada,
      catalogo: CATALOGO,
      tema: "qualquer",
      periodo: periodoDaBarreira(null, "nenhum", AGORA, null),
      card: { id: CARD.id, time_id: "t1", empresa_id: "e1" },
      pessoaId: ANA,
      agora: AGORA,
    });
    expect(linha.tema_dificuldade).toBeNull();
  });
});

describe("período da barreira e tempo travado (RF15)", () => {
  const ontem = new Date("2026-12-08T15:00:00Z");

  it("marcar a barreira abre o período", () => {
    expect(periodoDaBarreira(null, "acesso_permissao", AGORA, null)).toEqual({
      impedimento_registrado: "acesso_permissao",
      impedimento_desde: AGORA.toISOString(),
      impedimento_ate: null,
    });
  });

  it("voltar para 'nenhuma' fecha o período e mantém a categoria", () => {
    const aberto = { impedimento_registrado: "acesso_permissao", impedimento_desde: ontem.toISOString(), impedimento_ate: null };
    const fechado = periodoDaBarreira(aberto, "nenhum", AGORA, null);
    expect(fechado).toEqual({ ...aberto, impedimento_ate: AGORA.toISOString() });
    expect(tempoTravadoMs(fechado, AGORA)).toBe(86_400_000);
  });

  it("trocar a categoria com a barreira aberta não reinicia o tempo", () => {
    const aberto = { impedimento_registrado: "acesso_permissao", impedimento_desde: ontem.toISOString(), impedimento_ate: null };
    expect(periodoDaBarreira(aberto, "rede_infraestrutura", AGORA, null)).toEqual({ ...aberto, impedimento_registrado: "rede_infraestrutura" });
  });

  it("concluir o card fecha o período", () => {
    const aberto = { impedimento_registrado: "cliente_fornecedor", impedimento_desde: ontem.toISOString(), impedimento_ate: null };
    expect(fecharPeriodoNaConclusao(aberto, AGORA.toISOString())).toEqual({ ...aberto, impedimento_ate: AGORA.toISOString() });
    expect(fecharPeriodoNaConclusao({ ...aberto, impedimento_ate: ontem.toISOString() }, AGORA.toISOString()).impedimento_ate).toBe(ontem.toISOString());
  });

  it("barreira marcada só depois de o card concluir conta na categoria, sem tempo medido", () => {
    const periodo = periodoDaBarreira(null, "ambiente_fora_do_ar", AGORA, "2026-12-07T10:00:00Z");
    expect(periodo.impedimento_registrado).toBe("ambiente_fora_do_ar");
    expect(tempoTravadoMs(periodo, AGORA)).toBeNull();
  });

  it("aberta conta até agora", () => {
    expect(tempoTravadoMs({ impedimento_registrado: "outro", impedimento_desde: ontem.toISOString(), impedimento_ate: null }, AGORA)).toBe(86_400_000);
  });
});

describe("evidências do registro (RF06)", () => {
  const modeloAna = [
    { id: "c-docker", nome: "Docker", tipo: "tecnica" as const, especializacao: null, categoria: null },
    { id: "c-colab", nome: "Colaboração", tipo: "comportamental" as const, especializacao: null, categoria: null },
  ];
  const modeloBruno = [{ id: "c-colab-b", nome: "Trabalho em equipe e colaboração", tipo: "comportamental" as const, especializacao: null, categoria: null }];

  function evidencias(dificuldade: number) {
    return evidenciasDoRegistro({
      empresaId: "e1",
      autorId: ANA,
      card: CARD,
      tecnologias: ["Docker"],
      catalogo: CATALOGO,
      competenciasDoAutor: modeloAna,
      ajudas: [{ pessoaId: BRUNO, competencias: modeloBruno }],
      dificuldade,
    });
  }

  it("uma evidência de card por competência ligada à tecnologia, com link", () => {
    const doAutor = evidencias(3).filter((e) => e.pessoa_id === ANA);
    expect(doAutor).toEqual([
      expect.objectContaining({ tipo: "card", competencia_id: "c-docker", tecnologia: "Docker", origem_tipo: "card", origem_id: CARD.id, url_origem: CARD.url }),
    ]);
  });

  it("a ajuda vira evidência positiva, comportamental, para quem ajudou", () => {
    const deBruno = evidencias(3).filter((e) => e.pessoa_id === BRUNO);
    expect(deBruno).toEqual([
      expect.objectContaining({ tipo: "ajuda", competencia_id: "c-colab-b", tecnologia: null, origem_tipo: "card", url_origem: CARD.url }),
    ]);
  });

  it("acha a competência de colaboração pelo nome, ou nenhuma", () => {
    expect(competenciaDeColaboracao(modeloBruno)).toBe("c-colab-b");
    expect(competenciaDeColaboracao([{ id: "x", nome: "Comunicação", tipo: "comportamental", especializacao: null, categoria: null }])).toBeNull();
  });

  it("dificuldade 5 não reduz maturidade (regra 6)", () => {
    const modelo = [{ id: "c-docker", nome: "Docker", tipo: "tecnica" as const, peso: 3 }];
    const entrada = (lista: ReturnType<typeof evidencias>): EvidenciaEntrada[] =>
      lista
        .filter((e) => e.pessoa_id === ANA && e.competencia_id)
        .map((e, i) => ({ id: `e${i}`, competenciaId: e.competencia_id!, tipo: e.tipo, nivel: null }));
    const facil = calcularMaturidade(modelo, entrada(evidencias(1)));
    const dificil = calcularMaturidade(modelo, entrada(evidencias(5)));
    const sem = calcularMaturidade(modelo, []);
    expect(dificil).toEqual(facil);
    expect(dificil.prontidaoPct).toBeGreaterThanOrEqual(sem.prontidaoPct);
  });
});

describe("mensagem final", () => {
  it("sem desafio novo", () => {
    expect(mensagemFinal([])).toBe("Registro salvo.");
  });

  it("com desafio novo, fala da rota na trilha", () => {
    expect(mensagemFinal(["Docker"])).toBe("Registro salvo. Sua trilha ganhou uma rota sobre Docker.");
  });

  it("não usa palavras de julgamento", () => {
    const texto = mensagemFinal(["Docker", "Jest"]).toLowerCase();
    for (const palavra of ["avaliação", "nota", "ponto fraco"]) expect(texto).not.toContain(palavra);
  });
});
