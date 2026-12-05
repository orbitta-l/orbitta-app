// Material que a IA pode citar: documentos lidos do RH e referências públicas.
// Carregado com o cliente do usuário, então só vem o que o RH pode ver.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ErroHttp, erroDoBanco } from "./erros.ts";
import type { ContextoFontes } from "./dominio/fontes.ts";

export interface DocumentoLido {
  id: string;
  titulo: string;
  texto: string;
}

export interface Referencia {
  id: string;
  tipo: "cbo" | "sfia_habilidade" | "sfia_comportamento";
  codigo: string;
  titulo: string;
  descricao: string;
  nivel_min: number | null;
  nivel_max: number | null;
}

export interface MaterialRh {
  documentos: DocumentoLido[];
  referencias: Referencia[];
  contexto: ContextoFontes;
}

// Os documentos vão inteiros para a IA. Acima deste total, o pedido é
// recusado com aviso em vez de cortar o texto sem avisar.
const LIMITE_CARACTERES = 400_000;

export async function carregarMaterialRh(doUsuario: SupabaseClient): Promise<MaterialRh> {
  const [docs, refs] = await Promise.all([
    doUsuario.from("documentos_rh").select("id, titulo, texto").eq("status_extracao", "lido").order("criado_em"),
    doUsuario.from("referencias_publicas").select("id, tipo, codigo, titulo, descricao, nivel_min, nivel_max").order("codigo"),
  ]);
  erroDoBanco(docs.error, "Não foi possível ler os documentos");
  erroDoBanco(refs.error, "Não foi possível ler as referências");

  const documentos = (docs.data ?? []) as DocumentoLido[];
  const total = documentos.reduce((soma, d) => soma + d.texto.length, 0);
  if (total > LIMITE_CARACTERES) {
    throw new ErroHttp(413, "Os documentos somam texto demais para uma leitura só. Remova os que não falam de cargos, missão ou valores.");
  }

  const referencias = (refs.data ?? []) as Referencia[];
  return {
    documentos,
    referencias,
    contexto: {
      documentos: new Map(documentos.map((d) => [d.id, d.texto])),
      codigosCbo: new Set(referencias.filter((r) => r.tipo === "cbo").map((r) => r.codigo)),
      codigosSfia: new Set(referencias.filter((r) => r.tipo !== "cbo").map((r) => r.codigo)),
    },
  };
}

/** Documentos no formato que a IA lê, com o id para citar como fonte. */
export function documentosParaPrompt(documentos: DocumentoLido[]): string {
  return documentos
    .map((d) => `<documento id="${d.id}" titulo="${d.titulo.replace(/"/g, "'")}">\n${d.texto}\n</documento>`)
    .join("\n\n");
}

/** Referências no formato que a IA lê. */
export function referenciasParaPrompt(referencias: Referencia[]): string {
  return referencias
    .map((r) => {
      const niveis = r.nivel_min ? ` (níveis SFIA ${r.nivel_min} a ${r.nivel_max})` : "";
      return `- [${r.tipo}] ${r.codigo}: ${r.titulo}${niveis}. ${r.descricao}`;
    })
    .join("\n");
}
