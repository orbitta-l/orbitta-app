// Copiloto do líder (RF24; docs/plano-copiloto.md). Regras em código, sem
// banco: fontes numeradas a partir dos dados do time (que já chegam filtrados
// pelo RLS e por pode_ver), filtro pelo tema, pessoa citada fora do time e
// validação da resposta (afirmação sem fonte existente é descartada).
// TypeScript puro: roda nas Edge Functions (Deno) e nos testes (Vitest).

import { normalizar } from "./texto.ts";
import type { TecnologiaCatalogo } from "./tecnologias.ts";

export type Intencao = "quem_sabe" | "situacao_de" | "desafios" | "barreiras" | "trilhas" | "avaliacoes" | "fora_do_escopo";

export const INTENCOES: Intencao[] = ["quem_sabe", "situacao_de", "desafios", "barreiras", "trilhas", "avaliacoes", "fora_do_escopo"];

export const RESPOSTA_SEM_ACESSO = "Você não tem acesso aos dados dessa pessoa.";
export const RESPOSTA_FORA_DO_ESCOPO =
  "Eu respondo sobre o seu time: quem sabe o quê, desafios, barreiras, trilhas e avaliações. Experimente: \"Quem pode ajudar em testes?\" ou \"Onde o time está travado por barreiras?\"";
export const RESPOSTA_SEM_DADOS = "Ainda não há registros do time sobre isso. Quando os liderados registrarem os cards, a resposta aparece aqui.";

export const LIMITE_FONTES = 40;
export const LIMITE_TROCAS = 3;

export interface Fonte {
  id: string;
  pessoaId: string | null;
  pessoa: string | null;
  /** Tecnologia ou competência de que a fonte trata. */
  assunto: string;
  tipo: "evidencia" | "dificuldade" | "barreira" | "desafio" | "etapa" | "avaliacao";
  descricao: string;
  url: string | null;
}

interface Membro {
  id: string;
  nome: string;
}

const ROTULO_BARREIRA: Record<string, string> = {
  rede_infraestrutura: "rede ou infraestrutura",
  acesso_permissao: "acesso ou permissão",
  ambiente_fora_do_ar: "ambiente ou ferramenta fora do ar",
  dependencia_outro_time: "dependência de outro time",
  cliente_fornecedor: "cliente ou fornecedor",
  outro: "outro",
};

/** Fontes numeradas (F1, F2...) só de pessoas do time, na ordem em que chegam. */
export function montarFontes(d: {
  membros: Membro[];
  evidencias: { pessoa_id: string; tecnologia: string | null; competencia: string | null; tipo: string; descricao: string; url_origem: string | null }[];
  registros: {
    pessoa_id: string;
    tecnologias: string[];
    dificuldade: number | null;
    tema_dificuldade: string | null;
    impedimento: string | null;
    impedimento_registrado: string | null;
    card: { chave: string; url: string } | null;
  }[];
  desafios: { pessoa_id: string | null; tecnologia: string; escopo: string }[];
  etapas: { pessoa_id: string; tecnologia: string; status: string; ultimo_avanco_em?: string | null }[];
  avaliacoes?: { pessoa_id: string; status: string; ciclo: string }[];
}): Fonte[] {
  const nome = new Map(d.membros.map((m) => [m.id, m.nome]));
  const doTime = (id: string | null) => id === null || nome.has(id);
  const fontes: Omit<Fonte, "id">[] = [];

  for (const e of d.evidencias) {
    if (!doTime(e.pessoa_id)) continue;
    fontes.push({
      pessoaId: e.pessoa_id,
      pessoa: nome.get(e.pessoa_id) ?? null,
      assunto: e.competencia ?? e.tecnologia ?? "",
      tipo: "evidencia",
      descricao: e.descricao,
      url: e.url_origem,
    });
  }
  for (const r of d.registros) {
    if (!doTime(r.pessoa_id)) continue;
    const assunto = r.tecnologias.join(", ");
    if ((r.dificuldade ?? 0) >= 4) {
      fontes.push({
        pessoaId: r.pessoa_id,
        pessoa: nome.get(r.pessoa_id) ?? null,
        assunto,
        tipo: "dificuldade",
        // Esforço maior não é ponto fraco (regra 6): vira rota na trilha.
        descricao: `Card ${r.card?.chave ?? ""} com esforço maior em ${assunto}${r.tema_dificuldade ? ` (tema: ${r.tema_dificuldade})` : ""}`.trim(),
        url: r.card?.url ?? null,
      });
    }
    const categoria = r.impedimento_registrado ?? (r.impedimento && r.impedimento !== "nenhum" ? r.impedimento : null);
    if (categoria) {
      const aberta = r.impedimento && r.impedimento !== "nenhum";
      fontes.push({
        pessoaId: r.pessoa_id,
        pessoa: nome.get(r.pessoa_id) ?? null,
        assunto,
        tipo: "barreira",
        descricao: `Card ${r.card?.chave ?? ""} ${aberta ? "travado" : "que ficou travado"} por barreira de fora do time: ${ROTULO_BARREIRA[categoria] ?? categoria}`,
        url: r.card?.url ?? null,
      });
    }
  }
  for (const b of d.desafios) {
    if (!doTime(b.pessoa_id)) continue;
    fontes.push({
      pessoaId: b.pessoa_id,
      pessoa: b.pessoa_id ? nome.get(b.pessoa_id) ?? null : null,
      assunto: b.tecnologia,
      tipo: "desafio",
      descricao: b.escopo === "time" ? `Desafio do time em ${b.tecnologia}` : `Desafio aberto em ${b.tecnologia}`,
      url: null,
    });
  }
  for (const e of d.etapas) {
    if (!doTime(e.pessoa_id)) continue;
    fontes.push({
      pessoaId: e.pessoa_id,
      pessoa: nome.get(e.pessoa_id) ?? null,
      assunto: e.tecnologia,
      tipo: "etapa",
      descricao: `Etapa de trilha em ${e.tecnologia} (${e.status === "comprovada" ? "comprovada" : "em andamento"})`,
      url: null,
    });
  }
  for (const a of d.avaliacoes ?? []) {
    if (!doTime(a.pessoa_id)) continue;
    fontes.push({
      pessoaId: a.pessoa_id,
      pessoa: nome.get(a.pessoa_id) ?? null,
      assunto: "avaliação",
      tipo: "avaliacao",
      descricao: a.status === "autoavaliacao_feita" ? `Autoavaliação feita no ciclo ${a.ciclo}; falta a sua avaliação` : `Ciclo ${a.ciclo} aberto; autoavaliação pendente`,
      url: null,
    });
  }
  return fontes.slice(0, 400).map((f, i) => ({ ...f, id: `F${i + 1}` }));
}

function parecidos(a: string, b: string): boolean {
  if (a.length < 3 || b.length < 3) return a === b;
  return a.includes(b) || b.includes(a);
}

/**
 * Fontes ligadas ao tema: o próprio tema e as tecnologias do catálogo que
 * servem a ele ("testes" traz Jest e Cypress). Sem tema, todas. No máximo
 * LIMITE_FONTES, para caber no contexto do modelo.
 */
export function filtrarPorTema(fontes: Fonte[], tema: string | null | undefined, catalogo: TecnologiaCatalogo[]): Fonte[] {
  const alvo = normalizar(tema ?? "").trim();
  if (!alvo) return fontes.slice(0, LIMITE_FONTES);
  const palavrasDoTema = alvo.split(/\s+/).filter((p) => p.length >= 3);
  const termos = new Set<string>([alvo, ...palavrasDoTema]);
  for (const t of catalogo) {
    const nomes = [t.nome, ...t.apelidos].map(normalizar);
    const palavras = t.palavras_competencia.map(normalizar);
    if ([...nomes, ...palavras].some((n) => palavrasDoTema.some((p) => parecidos(n, p)))) nomes.forEach((n) => termos.add(n));
  }
  const lista = [...termos].filter((t) => t.length >= 2);
  return fontes.filter((f) => {
    const texto = normalizar(`${f.assunto} ${f.descricao}`);
    return lista.some((t) => texto.includes(t));
  }).slice(0, LIMITE_FONTES);
}

/** Pessoa citada na pergunta: do time, de fora do time, ou nenhuma. */
export function pessoaDoTime(
  citada: string | null | undefined,
  membros: Membro[],
): { situacao: "do_time"; id: string } | { situacao: "fora_do_time" } | { situacao: "nenhuma" } {
  const alvo = normalizar(citada ?? "").trim();
  if (!alvo) return { situacao: "nenhuma" };
  const partes = alvo.split(/\s+/);
  const achado = membros.find((m) => {
    const nomeDoMembro = normalizar(m.nome).split(/\s+/);
    return partes.every((p) => nomeDoMembro.includes(p));
  });
  return achado ? { situacao: "do_time", id: achado.id } : { situacao: "fora_do_time" };
}

export interface LinkDaFonte {
  rotulo: string;
  url: string | null;
  pessoaId: string | null;
}

export interface Afirmacao {
  texto: string;
  links: LinkDaFonte[];
}

/** Só ficam afirmações com ao menos uma fonte existente; os ids viram links. */
export function validarResposta(bruto: unknown, fontes: Fonte[]): { afirmacoes: Afirmacao[]; semDados: boolean } {
  const porId = new Map(fontes.map((f) => [f.id, f]));
  const lista = (bruto as { afirmacoes?: unknown })?.afirmacoes;
  const afirmacoes: Afirmacao[] = [];
  if (Array.isArray(lista)) {
    for (const a of lista) {
      const texto = typeof a?.texto === "string" ? a.texto.trim() : "";
      const ids: unknown[] = Array.isArray(a?.fontes) ? a.fontes : [];
      const achadas = [...new Set(ids.filter((id): id is string => typeof id === "string"))]
        .map((id) => porId.get(id))
        .filter((f): f is Fonte => !!f);
      if (!texto || !achadas.length) continue;
      const links = achadas
        .map((f) => ({ rotulo: `${f.pessoa ?? "Time"} · ${f.descricao}`, url: f.url, pessoaId: f.pessoaId, pessoa: f.pessoa ?? "" }))
        .sort((x, y) => x.pessoa.localeCompare(y.pessoa, "pt-BR") || x.rotulo.localeCompare(y.rotulo, "pt-BR"))
        .map(({ rotulo, url, pessoaId }) => ({ rotulo, url, pessoaId }));
      afirmacoes.push({ texto: texto.slice(0, 600), links });
    }
  }
  return { afirmacoes, semDados: afirmacoes.length === 0 };
}

export interface Troca {
  pergunta: string;
  resposta: string;
}

/** Só as últimas trocas, curtas: o contexto do modelo é pequeno e nada é guardado. */
export function historicoEnxuto(trocas: Troca[]): Troca[] {
  return trocas.slice(-LIMITE_TROCAS).map((t) => ({ pergunta: t.pergunta.slice(0, 300), resposta: t.resposta.slice(0, 600) }));
}

// ---------------------------------------------------------------- Prompts e esquemas

export const SISTEMA_ROTEAMENTO = `Você classifica a pergunta de um líder técnico sobre o próprio time.
Devolva a intenção, o tema (tecnologia ou competência citada, em poucas palavras; vazio se não houver) e o nome da pessoa citada (vazio se não houver).
Intenções: quem_sabe (quem pode ajudar ou sabe algo), situacao_de (como está uma pessoa), desafios, barreiras (obstáculos de fora do time), trilhas, avaliacoes (avaliações pendentes ou ciclos), fora_do_escopo (nada a ver com o time).`;

export const ESQUEMA_ROTEAMENTO = {
  type: "object",
  properties: {
    intencao: { type: "string", enum: INTENCOES },
    tema: { type: "string" },
    pessoa_citada: { type: "string" },
  },
  required: ["intencao", "tema", "pessoa_citada"],
};

export const SISTEMA_RESPOSTA = `Você é o copiloto de um líder técnico. Responda à pergunta usando só as fontes dadas (F1, F2...).
Regras:
- Cada afirmação cita ao menos uma fonte pelo id. Nunca invente pessoa, card ou fato.
- Barreira é obstáculo de fora do time (empresa, infraestrutura); nunca diga que a pessoa precisa aprender por causa de uma barreira.
- Esforço maior num card não é ponto fraco: é tema para a trilha.
- Ao listar pessoas, use ordem alfabética. Não compare colegas nem faça ranking.
- Frases curtas, em português do Brasil, sem emojis. Se as fontes não respondem, devolva sem_dados verdadeiro.`;

export const ESQUEMA_RESPOSTA = {
  type: "object",
  properties: {
    afirmacoes: {
      type: "array",
      items: {
        type: "object",
        properties: { texto: { type: "string" }, fontes: { type: "array", items: { type: "string" } } },
        required: ["texto", "fontes"],
      },
    },
    sem_dados: { type: "boolean" },
  },
  required: ["afirmacoes", "sem_dados"],
};

export function mensagemDeResposta(pergunta: string, fontes: Fonte[], historico: Troca[]): string {
  const antes = historico.length
    ? `Conversa anterior:\n${historico.map((t) => `- Pergunta: ${t.pergunta}\n  Resposta: ${t.resposta}`).join("\n")}\n\n`
    : "";
  const linhas = fontes.map((f) => `${f.id} | ${f.pessoa ?? "Time"} | ${f.tipo} | ${f.assunto} | ${f.descricao}`).join("\n");
  return `${antes}Pergunta: ${pergunta}\n\nFontes:\n${linhas || "(nenhuma)"}`;
}
