// Meus cards (RF04, ADR 0014): funções puras da tela do liderado. Os textos
// são acolhedores e sem julgamento: nada de "avaliação", "nota" ou "ponto fraco".

export type StatusCard = "a_fazer" | "em_andamento" | "concluido";

export type Barreira =
  | "nenhum"
  | "rede_infraestrutura"
  | "acesso_permissao"
  | "ambiente_fora_do_ar"
  | "dependencia_outro_time"
  | "cliente_fornecedor"
  | "outro";

export interface RegistroDoCard {
  tecnologias: string[];
  dificuldade: number;
  temaDificuldade: string | null;
  impedimento: Barreira | string;
  impedimentoOutro: string | null;
  ajudas: string[];
  atualizadoEm: string;
}

export interface MeuCard {
  id: string;
  chave: string;
  url: string;
  titulo: string;
  status: StatusCard;
  concluidoEm: string | null;
  registro: RegistroDoCard | null;
}

export interface TecnologiaDoCatalogo {
  nome: string;
  apelidos: string[];
}

/** Uma frase de apoio por nível: descreve o esforço, não a pessoa. */
export const FRASES_DIFICULDADE: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "Tranquilo: eu já sabia como fazer.",
  2: "Precisei relembrar algumas coisas.",
  3: "Pesquisei e testei até sair.",
  4: "Foi puxado: aprendi muita coisa nova.",
  5: "Travei por um bom tempo antes de sair.",
};

export const BARREIRAS: { valor: Barreira; rotulo: string }[] = [
  { valor: "nenhum", rotulo: "Nenhuma" },
  { valor: "rede_infraestrutura", rotulo: "Rede ou infraestrutura" },
  { valor: "acesso_permissao", rotulo: "Acesso ou permissão" },
  { valor: "ambiente_fora_do_ar", rotulo: "Ambiente ou ferramenta fora do ar" },
  { valor: "dependencia_outro_time", rotulo: "Dependência de outro time" },
  { valor: "cliente_fornecedor", rotulo: "Cliente ou fornecedor" },
  { valor: "outro", rotulo: "Outro" },
];

const ROTULO_BARREIRA = new Map(BARREIRAS.map((b) => [b.valor as string, b.rotulo]));

function chave(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#]/g, "");
}

/** Busca no catálogo pelo nome ou pelos apelidos ("reactjs" acha React). */
export function buscarTecnologias<T extends TecnologiaDoCatalogo>(termo: string, catalogo: T[]): T[] {
  const alvo = chave(termo);
  const ordenado = [...catalogo].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  if (!alvo) return ordenado;
  return ordenado.filter((t) => [t.nome, ...t.apelidos].some((n) => chave(n).includes(alvo)));
}

const ORDEM_ANDAMENTO: Record<StatusCard, number> = { em_andamento: 0, a_fazer: 1, concluido: 2 };

/** Em andamento e a fazer (nessa ordem) e concluídos (sem registro primeiro). */
export function separarCards(cards: MeuCard[]) {
  const emAndamento = cards
    .filter((c) => c.status !== "concluido")
    .sort((a, b) => ORDEM_ANDAMENTO[a.status] - ORDEM_ANDAMENTO[b.status] || a.chave.localeCompare(b.chave, "pt-BR", { numeric: true }));
  const concluidos = cards
    .filter((c) => c.status === "concluido")
    .sort((a, b) => Number(!!a.registro) - Number(!!b.registro) || (b.concluidoEm ?? "").localeCompare(a.concluidoEm ?? ""));
  return { emAndamento, concluidos };
}

export function seloDoCard(card: MeuCard): "Registrado" | "Sem registro" {
  return card.registro ? "Registrado" : "Sem registro";
}

export function rotuloDaBarreira(valor: string, outro: string | null): string {
  if (valor === "outro") return outro ?? "Outro";
  return ROTULO_BARREIRA.get(valor) ?? valor;
}

/** Resumo em texto do que foi registrado, para o cartão do card. */
export function resumoDoRegistro(registro: RegistroDoCard, nomes: Map<string, string>) {
  return {
    tecnologias: registro.tecnologias.join(", "),
    dificuldade: `${registro.dificuldade} de 5`,
    barreira: rotuloDaBarreira(registro.impedimento, registro.impedimentoOutro),
    ajuda: registro.ajudas.length ? registro.ajudas.map((id) => nomes.get(id) ?? "Colega do time").join(", ") : "Ninguém desta vez",
  };
}
