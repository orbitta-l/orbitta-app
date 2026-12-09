// Trilha e comprovação no banco (RF18 a RF20). As regras ficam em
// dominio/trilha.ts; aqui só se busca, chama a regra e grava.
// Usada pela função "trilha" (ações do liderado), no fim de "sincronizar-jira"
// e ao salvar um registro em "registrar-card".

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { erroDoBanco } from "./erros.ts";
import { modeloDaPessoa } from "./carreira.ts";
import { FORCA } from "./dominio/maturidade.ts";
import { competenciasDaTecnologia, type TecnologiaCatalogo } from "./dominio/tecnologias.ts";
import {
  type CardLido,
  comprovarPorCard,
  type ConteudoCatalogo,
  DIFICULDADE_QUE_COMPROVA,
  type EtapaExistente,
  montarTrilha,
  type OrigemEtapa,
  type StatusEtapa,
} from "./dominio/trilha.ts";

export interface ResultadoTrilhas {
  etapas_novas: number;
  etapas_comprovadas: number;
  barreiras_superadas: number;
  /** Pessoas com etapa comprovada: a maturidade delas precisa ser recalculada. */
  comprovaram: string[];
}

interface Registro {
  pessoa_id: string;
  tecnologias: string[];
  dificuldade: number | null;
  tema_dificuldade: string | null;
  criado_em: string;
  cards: { id: string; url: string; chave_externa: string; status: string; concluido_em: string | null; atualizado_na_origem: string | null } | null;
}

/** Data em que o card comprova: a conclusão no quadro (ADR 0014). */
const dataDoRegistro = (r: Registro) => new Date(r.cards?.concluido_em ?? r.cards?.atualizado_na_origem ?? r.criado_em);

/** Time de um liderado (o primeiro em que ele está como liderado). */
export async function timeDoLiderado(admin: SupabaseClient, pessoaId: string): Promise<string | null> {
  const { data } = await admin.from("membros_time").select("time_id").eq("pessoa_id", pessoaId).eq("papel", "liderado").limit(1).maybeSingle();
  return data?.time_id ?? null;
}

/**
 * Para cada pessoa: fecha as etapas comprovadas por card, depois completa a
 * trilha até 3 etapas. No fim, supera a barreira do time quando ninguém do
 * time tem mais a barreira individual daquela tecnologia aberta.
 */
export async function atualizarTrilhas(
  admin: SupabaseClient,
  empresaId: string,
  timeId: string,
  pessoaIds: string[],
): Promise<ResultadoTrilhas> {
  const resultado: ResultadoTrilhas = { etapas_novas: 0, etapas_comprovadas: 0, barreiras_superadas: 0, comprovaram: [] };
  if (!pessoaIds.length) return resultado;

  const [{ data: linhasRegistros, error: e1 }, { data: linhasConteudos, error: e2 }, { data: catalogo }] = await Promise.all([
    admin
      .from("registros_card")
      .select("pessoa_id, tecnologias, dificuldade, tema_dificuldade, criado_em, cards(id, url, chave_externa, status, concluido_em, atualizado_na_origem)")
      .eq("time_id", timeId),
    admin.from("conteudos").select("id, empresa_id, tecnologia, titulo, fornecedor, trecho, preferido").or(`empresa_id.is.null,empresa_id.eq.${empresaId}`),
    admin.from("tecnologias").select("nome, apelidos, palavras_competencia"),
  ]);
  erroDoBanco(e1, "Não foi possível ler os registros dos cards");
  erroDoBanco(e2, "Não foi possível ler o catálogo de conteúdos");

  const registros = (linhasRegistros ?? []) as unknown as Registro[];
  const tecnologias = (catalogo ?? []) as TecnologiaCatalogo[];
  const conteudos: ConteudoCatalogo[] = (linhasConteudos ?? []).map((c) => ({
    id: c.id,
    tecnologia: c.tecnologia,
    titulo: c.titulo,
    fornecedor: c.fornecedor,
    trecho: c.trecho,
    daEmpresa: c.empresa_id !== null,
    preferido: c.preferido,
  }));

  // Necessidades do time: em quantos cards cada tecnologia aparece.
  const cardsPorTecnologia = new Map<string, Set<string>>();
  for (const r of registros) {
    for (const t of r.tecnologias) {
      if (!cardsPorTecnologia.has(t)) cardsPorTecnologia.set(t, new Set());
      if (r.cards) cardsPorTecnologia.get(t)!.add(r.cards.id);
    }
  }
  const usoNoTime = [...cardsPorTecnologia].map(([tecnologia, cards]) => ({ tecnologia, cards: cards.size }));

  for (const pessoaId of pessoaIds) {
    const daPessoa = registros.filter((r) => r.pessoa_id === pessoaId);

    // 1. A trilha existe (uma por pessoa).
    const { data: trilha, error: erroTrilha } = await admin
      .from("trilhas")
      .upsert({ empresa_id: empresaId, pessoa_id: pessoaId, atualizada_em: new Date().toISOString() }, { onConflict: "pessoa_id" })
      .select("id")
      .single();
    erroDoBanco(erroTrilha, "Não foi possível criar a trilha");

    const { data: linhasEtapas, error: erroEtapas } = await admin
      .from("etapas")
      .select("id, tecnologia, origem, status, barreira_id, criado_em")
      .eq("pessoa_id", pessoaId);
    erroDoBanco(erroEtapas, "Não foi possível ler as etapas");
    const etapas: (EtapaExistente & { pessoaId: string })[] = (linhasEtapas ?? []).map((e) => ({
      id: e.id,
      pessoaId,
      tecnologia: e.tecnologia,
      origem: e.origem as OrigemEtapa,
      status: e.status as StatusEtapa,
      barreiraId: e.barreira_id,
      criadaEm: new Date(e.criado_em),
    }));

    // 2. Comprovação por card: só cards concluídos no quadro comprovam (RF20).
    const cardsLidos: CardLido[] = daPessoa.flatMap((r) =>
      r.cards?.status === "concluido" ? [{ cardId: r.cards.id, pessoaId, tecnologias: r.tecnologias, dificuldade: r.dificuldade, data: dataDoRegistro(r) }] : []
    );
    const provas = comprovarPorCard(etapas, cardsLidos);
    if (provas.length) {
      const modelo = await modeloDaPessoa(admin, pessoaId);
      for (const prova of provas) {
        const etapa = etapas.find((e) => e.id === prova.etapaId)!;
        const card = daPessoa.find((r) => r.cards?.id === prova.cardId)!.cards!;
        const agora = new Date().toISOString();

        const { error: erroEtapa } = await admin
          .from("etapas")
          .update({ status: "comprovada", passo: "comprovar", comprovada_em: agora, ultimo_avanco_em: agora, ajuste_motivo: null })
          .eq("id", etapa.id);
        erroDoBanco(erroEtapa, "Não foi possível fechar a etapa");
        etapa.status = "comprovada";

        const { error: erroComprovacao } = await admin.from("comprovacoes").insert({
          empresa_id: empresaId,
          etapa_id: etapa.id,
          pessoa_id: pessoaId,
          tipo: "card",
          card_id: card.id,
          url_prova: card.url,
          status: "aprovada",
        });
        erroDoBanco(erroComprovacao, "Não foi possível registrar a comprovação");

        // Evidência forte (regra 10.3), com o card como origem e link.
        const doCatalogo = tecnologias.find((t) => t.nome === etapa.tecnologia);
        const ligadas = doCatalogo && modelo ? competenciasDaTecnologia(doCatalogo, modelo.competencias) : [];
        const base = {
          empresa_id: empresaId,
          pessoa_id: pessoaId,
          tecnologia: etapa.tecnologia,
          tipo: "etapa",
          forca: FORCA.etapa,
          origem_tipo: "etapa",
          origem_id: etapa.id,
          url_origem: card.url,
          descricao: `Etapa de ${etapa.tecnologia} comprovada no card ${card.chave_externa}`,
        };
        const { error: erroEvidencia } = await admin
          .from("evidencias")
          .insert((ligadas.length ? ligadas : [null]).map((competencia_id) => ({ ...base, competencia_id })));
        erroDoBanco(erroEvidencia, "Não foi possível gravar a evidência da etapa");

        // A barreira ligada e qualquer barreira aberta da pessoa nessa tecnologia ficam superadas.
        const { data: superadas, error: erroBarreira } = await admin
          .from("barreiras")
          .update({ status: "superada", superada_em: agora })
          .eq("escopo", "individual")
          .eq("pessoa_id", pessoaId)
          .eq("tecnologia", etapa.tecnologia)
          .eq("status", "aberta")
          .select("id");
        erroDoBanco(erroBarreira, "Não foi possível marcar o desafio como superado");

        resultado.etapas_comprovadas++;
        resultado.barreiras_superadas += superadas?.length ?? 0;
      }
      resultado.comprovaram.push(pessoaId);
    }

    // 3. Completar a trilha até 3 etapas.
    const [{ data: barreiras }, { data: interesses }] = await Promise.all([
      admin.from("barreiras").select("id, tecnologia, detectada_em").eq("escopo", "individual").eq("pessoa_id", pessoaId).eq("status", "aberta"),
      admin.from("interesses").select("tema_livre, competencias(nome)").eq("pessoa_id", pessoaId),
    ]);
    const temaMaisRecente = (tecnologia: string) =>
      daPessoa
        .filter((r) => (r.dificuldade ?? 0) >= 4 && r.tema_dificuldade && r.tecnologias.includes(tecnologia))
        .sort((a, b) => dataDoRegistro(b).getTime() - dataDoRegistro(a).getTime())[0]?.tema_dificuldade ?? null;

    const novas = montarTrilha({
      barreiras: (barreiras ?? []).map((b) => ({ id: b.id, tecnologia: b.tecnologia, tema: temaMaisRecente(b.tecnologia), detectadaEm: new Date(b.detectada_em) })),
      usoNoTime,
      dominadas: [...new Set(daPessoa.filter((r) => r.dificuldade !== null && r.dificuldade <= DIFICULDADE_QUE_COMPROVA).flatMap((r) => r.tecnologias))],
      interesses: (interesses ?? [])
        .map((i) => i.tema_livre ?? (i.competencias as unknown as { nome: string } | null)?.nome ?? "")
        .filter(Boolean),
      etapas,
      conteudos,
    });
    if (novas.length) {
      const { error } = await admin.from("etapas").insert(
        novas.map((n) => ({
          empresa_id: empresaId,
          trilha_id: trilha!.id,
          pessoa_id: pessoaId,
          tecnologia: n.tecnologia,
          objetivo: n.objetivo,
          origem: n.origem,
          barreira_id: n.barreiraId,
          conteudo_id: n.conteudoId,
          prioridade: n.prioridade,
          passos: n.passos,
        })),
      );
      erroDoBanco(error, "Não foi possível montar a trilha");
      resultado.etapas_novas += novas.length;
    }
  }

  // 4. Barreira do time: superada quando alguém superou a individual e ninguém
  //    tem mais a individual aberta naquela tecnologia.
  const { data: doTime } = await admin.from("barreiras").select("id, tecnologia").eq("escopo", "time").eq("time_id", timeId).eq("status", "aberta");
  for (const b of doTime ?? []) {
    const { data: individuais } = await admin
      .from("barreiras")
      .select("status")
      .eq("escopo", "individual")
      .eq("time_id", timeId)
      .eq("tecnologia", b.tecnologia);
    const status = (individuais ?? []).map((i) => i.status);
    if (status.includes("superada") && !status.includes("aberta")) {
      await admin.from("barreiras").update({ status: "superada", superada_em: new Date().toISOString() }).eq("id", b.id);
      resultado.barreiras_superadas++;
    }
  }

  return resultado;
}
