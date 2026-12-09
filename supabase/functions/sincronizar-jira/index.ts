// RF03 a RF06, RF14, RF15: "sincronizar agora" do líder.
// Lê, só com leitura, os cards do projeto do time no Jira (todos na primeira
// vez; depois, os alterados desde a última sincronização), lê o bloco ORBITTA,
// extrai com a IA o tema das dificuldades 4 e 5 (o texto bruto não é guardado),
// grava registros e evidências, recalcula barreiras e maturidade.
// Uma falha num card não interrompe os outros; tudo fica em sincronizacoes.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { servir } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { gerarJson } from "../_shared/ia.ts";
import { tempoRestanteMs } from "../_shared/prazo.ts";
import { modeloDaPessoa, type ModeloDaPessoa, recalcularMaturidade } from "../_shared/carreira.ts";
import { type CardJira, contaJiraPorEmail, credenciaisJira, lerCardsDoProjeto } from "../_shared/jira.ts";
import { textoDoAdf } from "../_shared/dominio/adf.ts";
import { type BlocoLido, lerBloco } from "../_shared/dominio/bloco.ts";
import { competenciasDaTecnologia, normalizarTecnologia, type TecnologiaCatalogo } from "../_shared/dominio/tecnologias.ts";
import { detectarBarreiras } from "../_shared/dominio/diagnostico.ts";
import { FORCA } from "../_shared/dominio/maturidade.ts";
import { atualizarTrilhas } from "../_shared/trilha.ts";

const SISTEMA_EXTRACAO = `Você lê frases curtas em que um liderado conta a dificuldade que teve num card.
Para cada frase, devolva o tema da dificuldade em até 6 palavras (ex.: "mock de serviço externo", "volumes do Docker") e a tecnologia relacionada, escolhida entre as tecnologias do card.
Não repita a frase, não cite pessoas. Português do Brasil, sem emojis.`;

const ESQUEMA_EXTRACAO = {
  type: "object",
  properties: {
    itens: {
      type: "array",
      items: {
        type: "object",
        properties: { chave: { type: "string" }, tema: { type: "string" }, tecnologia: { type: "string" } },
        required: ["chave", "tema", "tecnologia"],
      },
    },
  },
  required: ["itens"],
};

interface Membro {
  pessoaId: string;
  usuarioJira: string | null;
  nome: string;
}

/** Liga o responsável do card (accountId) à pessoa do time pelo campo "usuário do Jira". */
async function mapaDeResponsaveis(cred: NonNullable<ReturnType<typeof credenciaisJira>>, membros: Membro[], cards: CardJira[]) {
  const mapa = new Map<string, string>();
  const responsaveis = new Map(cards.flatMap((c) => (c.fields.assignee ? [[c.fields.assignee.accountId, c.fields.assignee]] : [])));

  for (const m of membros) {
    const alvo = m.usuarioJira?.trim().toLowerCase();
    if (!alvo) continue;
    // 1. accountId, e-mail visível ou nome igual ao que está no card.
    const direto = [...responsaveis.values()].find(
      (r) => r.accountId.toLowerCase() === alvo || r.emailAddress?.toLowerCase() === alvo || r.displayName?.toLowerCase() === alvo,
    );
    if (direto) {
      mapa.set(direto.accountId, m.pessoaId);
      continue;
    }
    // 2. E-mail: busca o usuário no Jira.
    if (alvo.includes("@")) {
      const conta = await contaJiraPorEmail(cred, alvo);
      if (conta) mapa.set(conta, m.pessoaId);
    }
  }
  return mapa;
}

async function extrairTemas(
  admin: SupabaseClient,
  empresaId: string,
  itens: { chave: string; texto: string; tecnologias: string[] }[],
): Promise<Map<string, { tema: string; tecnologia: string }>> {
  const temas = new Map<string, { tema: string; tecnologia: string }>();
  if (!itens.length || tempoRestanteMs() < 40_000) return temas;
  try {
    const json = (await gerarJson({
      admin,
      empresaId,
      funcionalidade: "extrator-bloco",
      tarefa: "extracao",
      sistema: SISTEMA_EXTRACAO,
      mensagem: itens.map((i) => `- chave ${i.chave} | tecnologias: ${i.tecnologias.join(", ")} | frase: ${i.texto}`).join("\n"),
      esquema: ESQUEMA_EXTRACAO,
      maxTokens: 4000,
    })) as { itens?: { chave?: string; tema?: string; tecnologia?: string }[] };
    for (const item of json.itens ?? []) {
      if (item.chave && item.tema) temas.set(item.chave, { tema: item.tema.slice(0, 80), tecnologia: item.tecnologia ?? "" });
    }
  } catch (erro) {
    // RF05: falha da IA deixa o registro sem tema, sem quebrar a sincronização.
    console.error(`sincronizar-jira: extração sem IA (${erro instanceof Error ? erro.message : erro})`);
  }
  return temas;
}

servir("sincronizar-jira", { perfis: ["lider"] }, async ({ corpo, pessoa, admin }) => {
  const { data: time } = await admin
    .from("times")
    .select("id, projeto_externo")
    .eq("lider_id", pessoa.id)
    .maybeSingle();
  if (!time) throw new ErroHttp(404, "Crie o seu time antes de sincronizar.");
  if (!time.projeto_externo) throw new ErroHttp(400, "Informe a chave do projeto do Jira no seu time antes de sincronizar.");
  const cred = credenciaisJira();
  if (!cred) throw new ErroHttp(503, "A conexão com o Jira ainda não foi configurada pela equipe técnica.");

  const { data: ultima } = await admin
    .from("sincronizacoes")
    .select("inicio")
    .eq("time_id", time.id)
    .eq("status", "concluida")
    .order("inicio", { ascending: false })
    .limit(1)
    .maybeSingle();
  const completa = corpo.completa === true || !ultima;

  const { data: sinc, error: erroSinc } = await admin
    .from("sincronizacoes")
    .insert({ empresa_id: pessoa.empresa_id, time_id: time.id, iniciada_por: pessoa.id })
    .select("id")
    .single();
  erroDoBanco(erroSinc, "Não foi possível registrar a sincronização");

  const erros: { card: string; mensagem: string }[] = [];
  try {
    const cardsJira = await lerCardsDoProjeto(cred, time.projeto_externo, completa ? null : new Date(ultima!.inicio));

    const { data: linhasMembros } = await admin
      .from("membros_time")
      .select("pessoa_id, papel, pessoas(nome, usuario_jira)")
      .eq("time_id", time.id);
    const membros: Membro[] = (linhasMembros ?? []).map((l) => {
      const p = l.pessoas as unknown as { nome: string; usuario_jira: string | null };
      return { pessoaId: l.pessoa_id, nome: p?.nome ?? "", usuarioJira: p?.usuario_jira ?? null };
    });
    const responsaveis = await mapaDeResponsaveis(cred, membros, cardsJira);

    const { data: catalogo } = await admin.from("tecnologias").select("nome, apelidos, palavras_competencia");
    const tecnologias = (catalogo ?? []) as TecnologiaCatalogo[];

    // 1. Ler os blocos (código, sem IA). Um card com problema não para os outros.
    const lidos: { card: CardJira; pessoaId: string | null; bloco: BlocoLido; tecs: string[] }[] = [];
    for (const card of cardsJira) {
      try {
        const bloco = lerBloco(textoDoAdf(card.fields.description));
        const tecs = [...new Set(bloco.tecnologias.map((t) => normalizarTecnologia(t, tecnologias).nome))];
        const pessoaId = card.fields.assignee ? responsaveis.get(card.fields.assignee.accountId) ?? null : null;
        lidos.push({ card, pessoaId, bloco, tecs });
      } catch (erro) {
        erros.push({ card: card.key, mensagem: erro instanceof Error ? erro.message : "Falha ao ler o card." });
      }
    }

    // 2. Cards: só a chave e o link.
    const { data: cardsGravados, error: erroCards } = lidos.length
      ? await admin
          .from("cards")
          .upsert(
            lidos.map(({ card, pessoaId }) => ({
              empresa_id: pessoa.empresa_id,
              time_id: time.id,
              chave_externa: card.key,
              url: `${cred.base}/browse/${card.key}`,
              responsavel_id: pessoaId,
              atualizado_na_origem: card.fields.updated ?? null,
            })),
            { onConflict: "time_id,chave_externa" },
          )
          .select("id, chave_externa, url")
      : { data: [], error: null };
    erroDoBanco(erroCards, "Não foi possível gravar os cards");
    const idDoCard = new Map((cardsGravados ?? []).map((c) => [c.chave_externa, c]));

    // 3. Tema das dificuldades 4 e 5 (IA, tarefa de extração), em um pedido só.
    const temas = await extrairTemas(
      admin,
      pessoa.empresa_id,
      lidos
        .filter(({ bloco }) => (bloco.dificuldade ?? 0) >= 4 && bloco.textoDificuldade)
        .map(({ card, bloco, tecs }) => ({ chave: card.key, texto: bloco.textoDificuldade!.slice(0, 300), tecnologias: tecs })),
    );

    // 4. Registros do bloco: o extraído, sem o texto bruto.
    const registros = lidos.flatMap(({ card, pessoaId, bloco, tecs }) => {
      const gravado = idDoCard.get(card.key);
      if (!gravado) return [];
      return [{
        empresa_id: pessoa.empresa_id,
        card_id: gravado.id,
        time_id: time.id,
        pessoa_id: pessoaId,
        prioridade: bloco.prioridade,
        tecnologias: tecs,
        dificuldade: bloco.dificuldade,
        tema_dificuldade: temas.get(card.key)?.tema ?? null,
        impedimento: bloco.impedimento,
        impedimento_outro: bloco.impedimentoOutro,
        bloco_encontrado: bloco.encontrado,
        bloco_valido: bloco.valido,
        avisos: bloco.avisos,
        lido_em: new Date().toISOString(),
      }];
    });
    if (registros.length) {
      const { error } = await admin.from("registros_bloco").upsert(registros, { onConflict: "card_id" });
      erroDoBanco(error, "Não foi possível gravar os registros do bloco");
    }

    // 5. Evidências de card: uma por competência ligada à tecnologia; sem competência no modelo, fica a tecnologia.
    const modelos = new Map<string, ModeloDaPessoa | null>();
    for (const pessoaId of new Set(lidos.map((l) => l.pessoaId).filter((p): p is string => !!p))) {
      modelos.set(pessoaId, await modeloDaPessoa(admin, pessoaId));
    }
    const idsCards = lidos.map((l) => idDoCard.get(l.card.key)?.id).filter((id): id is string => !!id);
    if (idsCards.length) {
      const { error } = await admin.from("evidencias").delete().eq("origem_tipo", "card").in("origem_id", idsCards);
      erroDoBanco(error, "Não foi possível atualizar as evidências");
    }
    const evidencias = lidos.flatMap(({ card, pessoaId, bloco, tecs }) => {
      const gravado = idDoCard.get(card.key);
      if (!pessoaId || !gravado || !bloco.encontrado) return [];
      const competencias = modelos.get(pessoaId)?.competencias ?? [];
      return tecs.flatMap((tec) => {
        const doCatalogo = tecnologias.find((t) => t.nome === tec);
        const ligadas = doCatalogo ? competenciasDaTecnologia(doCatalogo, competencias) : [];
        const base = {
          empresa_id: pessoa.empresa_id,
          pessoa_id: pessoaId,
          tecnologia: tec,
          tipo: "card",
          forca: FORCA.card,
          origem_tipo: "card",
          origem_id: gravado.id,
          url_origem: gravado.url,
          descricao: `${tec} no card ${card.key}`,
        };
        const ids: (string | null)[] = ligadas.length ? ligadas : [null];
        return ids.map((competencia_id) => ({ ...base, competencia_id }));
      });
    });
    if (evidencias.length) {
      const { error } = await admin.from("evidencias").insert(evidencias);
      erroDoBanco(error, "Não foi possível gravar as evidências");
    }

    // 6. Barreiras do time inteiro, com todos os registros (não só os desta leitura).
    const { data: todos } = await admin
      .from("registros_bloco")
      .select("pessoa_id, tecnologias, dificuldade, lido_em, cards(atualizado_na_origem)")
      .eq("time_id", time.id)
      .gte("dificuldade", 4)
      .not("pessoa_id", "is", null);
    const { individuais, doTime } = detectarBarreiras(
      (todos ?? []).flatMap((r) =>
        (r.tecnologias as string[]).map((tecnologia) => ({
          pessoaId: r.pessoa_id as string,
          tecnologia,
          dificuldade: r.dificuldade as number,
          data: new Date((r.cards as unknown as { atualizado_na_origem: string | null } | null)?.atualizado_na_origem ?? r.lido_em),
        })),
      ),
    );
    if (individuais.length) {
      const { error } = await admin.from("barreiras").upsert(
        individuais.map((b) => ({
          empresa_id: pessoa.empresa_id,
          escopo: "individual",
          time_id: time.id,
          pessoa_id: b.pessoaId,
          tecnologia: b.tecnologia,
        })),
        { onConflict: "escopo,time_id,pessoa_id,tecnologia", ignoreDuplicates: true },
      );
      erroDoBanco(error, "Não foi possível gravar os desafios");
    }
    for (const b of doTime) {
      const { data: existente } = await admin
        .from("barreiras")
        .select("id")
        .eq("escopo", "time")
        .eq("time_id", time.id)
        .eq("tecnologia", b.tecnologia)
        .is("pessoa_id", null)
        .maybeSingle();
      const { error } = existente
        ? await admin.from("barreiras").update({ pessoas_afetadas: b.pessoas }).eq("id", existente.id)
        : await admin.from("barreiras").insert({
            empresa_id: pessoa.empresa_id,
            escopo: "time",
            time_id: time.id,
            tecnologia: b.tecnologia,
            pessoas_afetadas: b.pessoas,
          });
      erroDoBanco(error, "Não foi possível gravar o desafio do time");
    }

    // 7. Trilhas (RF18 a RF20): cards novos comprovam etapas; barreiras novas viram etapas.
    //    Uma falha aqui não desfaz a leitura do quadro.
    let trilhas: Awaited<ReturnType<typeof atualizarTrilhas>> | null = null;
    try {
      const liderados = (linhasMembros ?? []).filter((l) => l.papel === "liderado").map((l) => l.pessoa_id);
      trilhas = await atualizarTrilhas(admin, pessoa.empresa_id, time.id, liderados);
    } catch (erro) {
      erros.push({ card: "", mensagem: `Trilhas: ${erro instanceof Error ? erro.message : "falha ao atualizar."}` });
    }

    // 8. Maturidade de quem teve card lido ou etapa comprovada (só de quem já concluiu a primeira avaliação).
    const recalcular = new Set([...modelos.keys(), ...(trilhas?.comprovaram ?? [])]);
    for (const pessoaId of recalcular) await recalcularMaturidade(admin, pessoaId, pessoa.empresa_id);

    const blocosValidos = registros.filter((r) => r.bloco_valido).length;
    await admin
      .from("sincronizacoes")
      .update({ fim: new Date().toISOString(), cards_lidos: lidos.length, blocos_validos: blocosValidos, erros, status: "concluida" })
      .eq("id", sinc!.id);

    return {
      cards_lidos: lidos.length,
      blocos_validos: blocosValidos,
      avisos: registros.filter((r) => !r.bloco_valido).length,
      barreiras_individuais: individuais.length,
      barreiras_do_time: doTime.length,
      sem_responsavel: lidos.filter((l) => !l.pessoaId).length,
      etapas_novas: trilhas?.etapas_novas ?? 0,
      etapas_comprovadas: trilhas?.etapas_comprovadas ?? 0,
      barreiras_superadas: trilhas?.barreiras_superadas ?? 0,
      completa,
    };
  } catch (erro) {
    await admin
      .from("sincronizacoes")
      .update({
        fim: new Date().toISOString(),
        status: "erro",
        erros: [...erros, { card: "", mensagem: erro instanceof Error ? erro.message : "Falha na sincronização." }],
      })
      .eq("id", sinc!.id);
    throw erro;
  }
});
