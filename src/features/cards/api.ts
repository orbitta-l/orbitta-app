// Meus cards (RF04, ADR 0014). Leituras pelo RLS: cards de que a pessoa é
// responsável e registros pela pode_ver(pessoa, 'registros'). Colegas pela
// função colegas_do_time() (só id e nome). A escrita passa só pela Edge
// Function "registrar-card".

import { db, garantir } from "@/shared/lib/supabase";
import { invocarFuncao, TEMPO_IA_MS } from "@/shared/lib/invokeFunction";
import type { Barreira, MeuCard, StatusCard, TecnologiaDoCatalogo } from "./cards";

interface LinhaCard {
  id: string;
  chave_externa: string;
  url: string;
  titulo: string | null;
  status: string;
  concluido_em: string | null;
  registros_card: {
    pessoa_id: string;
    tecnologias: string[];
    dificuldade: number | null;
    tema_dificuldade: string | null;
    impedimento: string | null;
    impedimento_outro: string | null;
    ajudas: string[];
    atualizado_em: string;
  }[];
}

export async function carregarMeusCards(pessoaId: string): Promise<MeuCard[]> {
  const linhas = garantir(
    await db
      .from("cards")
      .select(
        "id, chave_externa, url, titulo, status, concluido_em, registros_card(pessoa_id, tecnologias, dificuldade, tema_dificuldade, impedimento, impedimento_outro, ajudas, atualizado_em)",
      )
      .eq("responsavel_id", pessoaId)
      .order("atualizado_na_origem", { ascending: false, nullsFirst: false }),
    "Não foi possível carregar os seus cards",
  ) as unknown as LinhaCard[];

  return linhas.map((c) => {
    const r = c.registros_card.find((x) => x.pessoa_id === pessoaId) ?? null;
    return {
      id: c.id,
      chave: c.chave_externa,
      url: c.url,
      titulo: c.titulo ?? c.chave_externa,
      status: c.status as StatusCard,
      concluidoEm: c.concluido_em,
      registro: r
        ? {
            tecnologias: r.tecnologias,
            dificuldade: r.dificuldade ?? 1,
            temaDificuldade: r.tema_dificuldade,
            impedimento: r.impedimento ?? "nenhum",
            impedimentoOutro: r.impedimento_outro,
            ajudas: r.ajudas ?? [],
            atualizadoEm: r.atualizado_em,
          }
        : null,
    };
  });
}

export async function carregarCatalogo(): Promise<TecnologiaDoCatalogo[]> {
  return garantir(await db.from("tecnologias").select("nome, apelidos"), "Não foi possível carregar as tecnologias") as TecnologiaDoCatalogo[];
}

export async function carregarColegas(): Promise<{ id: string; nome: string }[]> {
  return garantir(await db.rpc("colegas_do_time"), "Não foi possível carregar os colegas do time") as { id: string; nome: string }[];
}

export interface EntradaRegistro {
  cardId: string;
  tecnologias: string[];
  dificuldade: number;
  textoDificuldade: string;
  impedimento: Barreira;
  impedimentoOutro: string;
  ajudas: string[];
}

export interface ResultadoRegistro {
  registro_id: string;
  mensagem: string;
  desafios_novos: string[];
  etapas_comprovadas: number;
}

/** A IA só entra com dificuldade 4 ou 5 e texto; o tempo limite é o das chamadas com IA. */
export const registrarCard = (e: EntradaRegistro) =>
  invocarFuncao<ResultadoRegistro>(
    "registrar-card",
    {
      card_id: e.cardId,
      tecnologias: e.tecnologias,
      dificuldade: e.dificuldade,
      textoDificuldade: e.dificuldade >= 4 ? e.textoDificuldade : "",
      impedimento: e.impedimento,
      impedimentoOutro: e.impedimento === "outro" ? e.impedimentoOutro : "",
      ajudas: e.ajudas,
    },
    TEMPO_IA_MS,
  );
