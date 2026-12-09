// Leitor do bloco ORBITTA (RF04, PRD seção 4). Código, sem IA: expressões
// regulares e leitura tolerante (maiúsculas, acentos, espaços, travessões que
// o Jira põe no lugar de "---"). Bloco ausente ou fora do formato gera aviso,
// nunca erro.

import { normalizar } from "./texto.ts";

export type Prioridade = "alta" | "media" | "baixa";

export type Impedimento =
  | "nenhum"
  | "rede_infraestrutura"
  | "acesso_permissao"
  | "ambiente_fora_do_ar"
  | "dependencia_outro_time"
  | "cliente_fornecedor"
  | "outro";

export const ROTULO_IMPEDIMENTO: Record<Exclude<Impedimento, "nenhum">, string> = {
  rede_infraestrutura: "Rede ou infraestrutura",
  acesso_permissao: "Acesso ou permissão",
  ambiente_fora_do_ar: "Ambiente ou ferramenta fora do ar",
  dependencia_outro_time: "Dependência de outro time",
  cliente_fornecedor: "Cliente ou fornecedor",
  outro: "Outro",
};

export interface BlocoLido {
  encontrado: boolean;
  valido: boolean;
  descricao: string | null;
  prioridade: Prioridade | null;
  tecnologias: string[];
  dificuldade: number | null;
  /** Texto depois da nota; vai para o extrator e não é guardado. */
  textoDificuldade: string | null;
  impedimento: Impedimento | null;
  impedimentoOutro: string | null;
  ajudas: string[];
  avisos: string[];
}

const IMPEDIMENTOS: Record<string, Impedimento> = {
  "nenhum": "nenhum",
  "nenhuma": "nenhum",
  "rede ou infraestrutura": "rede_infraestrutura",
  "acesso ou permissao": "acesso_permissao",
  "ambiente ou ferramenta fora do ar": "ambiente_fora_do_ar",
  "dependencia de outro time": "dependencia_outro_time",
  "cliente ou fornecedor": "cliente_fornecedor",
};

const CHAVES: Record<string, keyof typeof LINHAS> = {
  "descricao": "descricao",
  "prioridade": "prioridade",
  "tecnologias": "tecnologias",
  "tecnologia": "tecnologias",
  "dificuldade": "dificuldade",
  // A linha se chama "barreira" (ADR 0011); "impedimento externo" é o nome antigo e continua valendo.
  "barreira": "impedimento",
  "barreiras": "impedimento",
  "barreira externa": "impedimento",
  "impedimento externo": "impedimento",
  "impedimento": "impedimento",
  "ajuda": "ajuda",
  "ajudas": "ajuda",
};

const LINHAS = { descricao: "", prioridade: "", tecnologias: "", dificuldade: "", impedimento: "", ajuda: "" };

/** Tira traços, travessões e espaços das pontas: "— ORBITTA —" vira "orbitta". */
function semTracos(linha: string): string {
  return normalizar(linha.replace(/[-–—_=]+/g, " "));
}

function vazioOuTraco(linha: string): boolean {
  return semTracos(linha) === "";
}

export function lerBloco(descricaoDoCard: string): BlocoLido {
  const lido: BlocoLido = {
    encontrado: false,
    valido: false,
    descricao: null,
    prioridade: null,
    tecnologias: [],
    dificuldade: null,
    textoDificuldade: null,
    impedimento: null,
    impedimentoOutro: null,
    ajudas: [],
    avisos: [],
  };

  const linhas = descricaoDoCard.replace(/\r/g, "").split("\n");
  const inicio = linhas.findIndex((l) => semTracos(l) === "orbitta");
  if (inicio < 0) {
    lido.avisos.push("Card sem bloco ORBITTA.");
    return lido;
  }
  lido.encontrado = true;

  let fim = linhas.findIndex((l, i) => i > inicio && semTracos(l) === "fim");
  if (fim < 0) {
    lido.avisos.push("Falta a linha de fim do bloco.");
    fim = linhas.length;
  }

  const valores: Partial<Record<keyof typeof LINHAS, string>> = {};
  for (const linha of linhas.slice(inicio + 1, fim)) {
    if (vazioOuTraco(linha)) continue;
    const dois = linha.indexOf(":");
    if (dois < 0) continue;
    const chave = CHAVES[normalizar(linha.slice(0, dois))];
    if (chave && valores[chave] === undefined) valores[chave] = linha.slice(dois + 1).trim();
  }

  lido.descricao = valores.descricao || null;

  if (valores.prioridade) {
    const p = normalizar(valores.prioridade);
    if (p === "alta" || p === "media" || p === "baixa") lido.prioridade = p;
    else lido.avisos.push("A prioridade precisa ser alta, média ou baixa.");
  }

  if (valores.tecnologias === undefined || !valores.tecnologias.trim()) {
    lido.avisos.push("Falta a linha tecnologias.");
  } else {
    lido.tecnologias = valores.tecnologias.split(/[,;]/).map((t) => t.trim()).filter(Boolean);
  }

  if (valores.dificuldade === undefined) {
    lido.avisos.push("Falta a linha dificuldade.");
  } else {
    const m = valores.dificuldade.match(/^([1-5])\s*(?:[-–—:]\s*(.*))?$/);
    if (m) {
      lido.dificuldade = Number(m[1]);
      lido.textoDificuldade = m[2]?.trim() || null;
    } else {
      lido.avisos.push("A dificuldade precisa ser um número de 1 a 5.");
    }
  }

  if (valores.impedimento === undefined) {
    lido.avisos.push("Falta a linha barreira.");
  } else {
    const bruto = valores.impedimento;
    const outro = bruto.match(/^\s*outro\s*(?:[:\-–—]\s*(.*))?$/i);
    const conhecido = IMPEDIMENTOS[normalizar(bruto)];
    if (conhecido) lido.impedimento = conhecido;
    else if (outro) {
      lido.impedimento = "outro";
      lido.impedimentoOutro = outro[1]?.trim() || null;
    } else lido.avisos.push("Barreira fora da lista.");
  }

  if (valores.ajuda) {
    lido.ajudas = [...valores.ajuda.matchAll(/@([\p{L}\p{N}._-]+)/gu)].map((m) => m[1]);
  }

  lido.valido = lido.avisos.length === 0;
  return lido;
}
