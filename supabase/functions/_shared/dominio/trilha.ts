// Trilha (RF18, RF19) e comprovação (RF20), em código e sem IA.
//
// Montagem: até 3 etapas ocupando a trilha. Ordem de prioridade (regras 17 a 20):
//   1. barreira individual aberta;
//   2. necessidade do time: tecnologia usada em muitos cards do time que a
//      pessoa ainda não usou sem dificuldade alta;
//   3. interesse: no máximo 1 etapa, só se não for também uma necessidade.
// O conteúdo vem do catálogo: primeiro os preferidos do RH, depois o catálogo base.
//
// Comprovação: um card da pessoa, mais novo que a etapa, com a mesma
// tecnologia e dificuldade até 3, fecha a etapa.

export type OrigemEtapa = "barreira" | "necessidade" | "interesse";
export type Passo = "entender" | "praticar" | "aplicar" | "comprovar";
export type StatusEtapa = "ativa" | "comprovada" | "pausada" | "ajuste_pedido";

export const PASSOS: Passo[] = ["entender", "praticar", "aplicar", "comprovar"];
export const LIMITE_ATIVAS = 3;
/** Dificuldade máxima de um card que comprova a etapa (menor que a de barreira, 4). */
export const DIFICULDADE_QUE_COMPROVA = 3;
/** Uma tecnologia vira necessidade do time quando aparece em ao menos este número de cards. */
export const MINIMO_CARDS_NECESSIDADE = 3;

const PRIORIDADE: Record<OrigemEtapa, 1 | 2 | 3> = { barreira: 1, necessidade: 2, interesse: 3 };
const ocupa = (s: StatusEtapa) => s === "ativa" || s === "ajuste_pedido";
const chave = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export interface ConteudoCatalogo {
  id: string;
  tecnologia: string;
  titulo: string;
  fornecedor: string;
  trecho: string | null;
  /** Conteúdo da empresa (fornecedor preferido do RH). */
  daEmpresa: boolean;
  preferido: boolean;
}

export interface EtapaExistente {
  id: string;
  tecnologia: string;
  origem: OrigemEtapa;
  status: StatusEtapa;
  barreiraId: string | null;
  criadaEm: Date;
}

export interface EntradaTrilha {
  /** Barreiras individuais abertas da pessoa. */
  barreiras: { id: string; tecnologia: string; tema: string | null; detectadaEm: Date }[];
  /** Tecnologias dos cards do time e em quantos cards aparecem. */
  usoNoTime: { tecnologia: string; cards: number }[];
  /** Tecnologias que a pessoa já usou num card sem dificuldade alta. */
  dominadas: string[];
  /** Interesses da pessoa: nome da competência ou tema livre. */
  interesses: string[];
  etapas: EtapaExistente[];
  conteudos: ConteudoCatalogo[];
}

export interface EtapaNova {
  origem: OrigemEtapa;
  tecnologia: string;
  barreiraId: string | null;
  prioridade: 1 | 2 | 3;
  objetivo: string;
  passos: Record<Passo, string>;
  conteudoId: string | null;
}

/** Conteúdo para a tecnologia: preferidos da empresa, depois os da empresa, depois o catálogo base. */
export function escolherConteudo(tecnologia: string, conteudos: ConteudoCatalogo[]): ConteudoCatalogo | null {
  const daTecnologia = conteudos.filter((c) => chave(c.tecnologia) === chave(tecnologia));
  const nota = (c: ConteudoCatalogo) => (c.daEmpresa && c.preferido ? 0 : c.daEmpresa ? 1 : 2);
  return [...daTecnologia].sort((a, b) => nota(a) - nota(b))[0] ?? null;
}

export function textosDosPassos(tecnologia: string, conteudo: ConteudoCatalogo | null, tema: string | null): Record<Passo, string> {
  return {
    entender: conteudo
      ? `Estude "${conteudo.titulo}" (${conteudo.fornecedor})${conteudo.trecho ? `, com foco em: ${conteudo.trecho.toLowerCase()}` : ""}.`
      : `Leia a introdução da documentação oficial de ${tecnologia}.`,
    praticar: tema
      ? `Repita fora do projeto o ponto que travou nos seus cards: ${tema}.`
      : `Faça um exercício pequeno com ${tecnologia} fora do projeto, repetindo o que viu no conteúdo.`,
    aplicar: `Use ${tecnologia} numa tarefa real do time. Se puder, combine com o líder um card com ${tecnologia}.`,
    comprovar: `Feche um card com ${tecnologia} e dificuldade até ${DIFICULDADE_QUE_COMPROVA} no bloco ORBITTA. Na próxima sincronização, a etapa fecha sozinha.`,
  };
}

function objetivo(origem: OrigemEtapa, tecnologia: string, tema: string | null): string {
  if (origem === "barreira") return tema ? `Ganhar segurança em ${tecnologia}: ${tema}` : `Ganhar segurança em ${tecnologia}`;
  if (origem === "necessidade") return `Aprender ${tecnologia}, muito usada nos cards do time`;
  return `Explorar ${tecnologia}, um interesse seu`;
}

/** Etapas novas para completar a trilha, sem passar de 3 ocupando e sem repetir tecnologia. */
export function montarTrilha(e: EntradaTrilha): EtapaNova[] {
  const ocupadas = e.etapas.filter((x) => ocupa(x.status));
  let vagas = LIMITE_ATIVAS - ocupadas.length;
  if (vagas <= 0) return [];

  // Tecnologias que já têm etapa em andamento ou pausada não ganham outra.
  const emCurso = new Set(e.etapas.filter((x) => x.status !== "comprovada").map((x) => chave(x.tecnologia)));
  const barreirasComEtapa = new Set(e.etapas.map((x) => x.barreiraId).filter(Boolean));
  const dominadas = new Set(e.dominadas.map(chave));
  const novas: EtapaNova[] = [];

  const acrescentar = (origem: OrigemEtapa, tecnologia: string, tema: string | null, barreiraId: string | null) => {
    if (vagas <= 0 || emCurso.has(chave(tecnologia))) return;
    const conteudo = escolherConteudo(tecnologia, e.conteudos);
    novas.push({
      origem,
      tecnologia,
      barreiraId,
      prioridade: PRIORIDADE[origem],
      objetivo: objetivo(origem, tecnologia, tema),
      passos: textosDosPassos(tecnologia, conteudo, tema),
      conteudoId: conteudo?.id ?? null,
    });
    emCurso.add(chave(tecnologia));
    vagas--;
  };

  // 1. Barreiras, da mais antiga para a mais nova.
  for (const b of [...e.barreiras].sort((a, b) => a.detectadaEm.getTime() - b.detectadaEm.getTime())) {
    if (!barreirasComEtapa.has(b.id)) acrescentar("barreira", b.tecnologia, b.tema, b.id);
  }

  // 2. Necessidades do time, da mais usada para a menos usada.
  const necessidades = e.usoNoTime
    .filter((u) => u.cards >= MINIMO_CARDS_NECESSIDADE && !dominadas.has(chave(u.tecnologia)))
    .sort((a, b) => b.cards - a.cards || a.tecnologia.localeCompare(b.tecnologia));
  const comprovadas = new Set(e.etapas.filter((x) => x.status === "comprovada").map((x) => chave(x.tecnologia)));
  for (const n of necessidades) {
    if (!comprovadas.has(chave(n.tecnologia))) acrescentar("necessidade", n.tecnologia, null, null);
  }

  // 3. No máximo 1 interesse ocupando a trilha, e só o que não é necessidade.
  const temInteresse = ocupadas.some((x) => x.origem === "interesse");
  const ehNecessidade = new Set(necessidades.map((n) => chave(n.tecnologia)));
  if (!temInteresse) {
    const interesse = e.interesses.find((i) => !ehNecessidade.has(chave(i)) && !comprovadas.has(chave(i)));
    if (interesse) acrescentar("interesse", interesse, null, null);
  }

  return novas;
}

export interface CardLido {
  cardId: string;
  pessoaId: string;
  tecnologias: string[];
  dificuldade: number | null;
  data: Date;
}

/** Etapas que um card comprova: mesma pessoa, card mais novo que a etapa, mesma tecnologia, dificuldade até 3. */
export function comprovarPorCard(
  etapas: (EtapaExistente & { pessoaId: string })[],
  cards: CardLido[],
): { etapaId: string; cardId: string }[] {
  const resultado: { etapaId: string; cardId: string }[] = [];
  const usados = new Set<string>();
  for (const etapa of etapas) {
    if (!ocupa(etapa.status)) continue;
    const prova = cards
      .filter((c) =>
        c.pessoaId === etapa.pessoaId &&
        !usados.has(c.cardId) &&
        c.dificuldade !== null &&
        c.dificuldade <= DIFICULDADE_QUE_COMPROVA &&
        c.data.getTime() > etapa.criadaEm.getTime() &&
        c.tecnologias.some((t) => chave(t) === chave(etapa.tecnologia))
      )
      .sort((a, b) => a.data.getTime() - b.data.getTime())[0];
    if (prova) {
      usados.add(prova.cardId);
      resultado.push({ etapaId: etapa.id, cardId: prova.cardId });
    }
  }
  return resultado;
}

/** Próximo passo que a própria pessoa marca; "comprovar" só fecha com prova. */
export function proximoPasso(atual: Passo): Passo | null {
  const i = PASSOS.indexOf(atual);
  return i >= 0 && i < PASSOS.length - 1 ? PASSOS[i + 1] : null;
}
