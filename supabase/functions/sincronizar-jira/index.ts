// RF03, RF15, RF20 (ADR 0014): "sincronizar agora" do líder.
// Lê, só com leitura, os cards do projeto do time no Jira (todos na primeira
// vez; depois, os alterados desde a última sincronização) e grava de cada um
// só chave, link, título, responsável, status e data de conclusão. Não lê a
// descrição: o liderado registra o card no ORBITTA (registrar-card). No fim,
// fecha as barreiras dos cards concluídos, grava as evidências de registros que
// ainda não têm (os do seed), recalcula desafios e confere a comprovação de etapas.
// Uma falha não interrompe os outros cards; tudo fica em sincronizacoes.

import { servir } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { recalcularMaturidade } from "../_shared/carreira.ts";
import { type CardJira, contaJiraPorEmail, credenciaisJira, lerCardsDoProjeto } from "../_shared/jira.ts";
import { cardDoJira } from "../_shared/dominio/registro.ts";
import { fecharBarreirasDosConcluidos, processarRegistrosSemEvidencia, recalcularDesafiosDoTime } from "../_shared/registro.ts";
import { atualizarTrilhas } from "../_shared/trilha.ts";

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

    // 1. Cards: chave, link, título, responsável, status e data de conclusão.
    const linhas: ReturnType<typeof cardDoJira>[] = [];
    for (const card of cardsJira) {
      try {
        const responsavelId = card.fields.assignee ? responsaveis.get(card.fields.assignee.accountId) ?? null : null;
        linhas.push(cardDoJira(card as CardJira, { base: cred.base, empresaId: pessoa.empresa_id, timeId: time.id, responsavelId }));
      } catch (erro) {
        erros.push({ card: card.key, mensagem: erro instanceof Error ? erro.message : "Falha ao ler o card." });
      }
    }
    if (linhas.length) {
      const { error } = await admin.from("cards").upsert(linhas, { onConflict: "time_id,chave_externa" });
      erroDoBanco(error, "Não foi possível gravar os cards");
    }

    // 2. Barreiras dos cards concluídos: o tempo travado termina na conclusão (RF15).
    let barreirasFechadas = 0;
    try {
      barreirasFechadas = await fecharBarreirasDosConcluidos(admin, time.id);
    } catch (erro) {
      erros.push({ card: "", mensagem: `Barreiras: ${erro instanceof Error ? erro.message : "falha ao fechar."}` });
    }

    // 3. Registros ainda sem evidência (seed da demonstração) e desafios do time (RF14).
    let afetados: string[] = [];
    try {
      afetados = await processarRegistrosSemEvidencia(admin, pessoa.empresa_id, time.id);
      await recalcularDesafiosDoTime(admin, pessoa.empresa_id, time.id);
    } catch (erro) {
      erros.push({ card: "", mensagem: `Registros: ${erro instanceof Error ? erro.message : "falha ao processar."}` });
    }

    // 4. Trilhas (RF18 a RF20): cards concluídos com registro comprovam etapas.
    //    Uma falha aqui não desfaz a leitura do quadro.
    let trilhas: Awaited<ReturnType<typeof atualizarTrilhas>> | null = null;
    try {
      const liderados = (linhasMembros ?? []).filter((l) => l.papel === "liderado").map((l) => l.pessoa_id);
      trilhas = await atualizarTrilhas(admin, pessoa.empresa_id, time.id, liderados);
    } catch (erro) {
      erros.push({ card: "", mensagem: `Trilhas: ${erro instanceof Error ? erro.message : "falha ao atualizar."}` });
    }

    // 5. Maturidade de quem ganhou evidência ou teve etapa comprovada (só de quem já concluiu a primeira avaliação).
    for (const pessoaId of new Set([...afetados, ...(trilhas?.comprovaram ?? [])])) await recalcularMaturidade(admin, pessoaId, pessoa.empresa_id);

    await admin
      .from("sincronizacoes")
      .update({ fim: new Date().toISOString(), cards_lidos: linhas.length, erros, status: "concluida" })
      .eq("id", sinc!.id);

    return {
      cards_lidos: linhas.length,
      concluidos: linhas.filter((l) => l.status === "concluido").length,
      sem_responsavel: linhas.filter((l) => !l.responsavel_id).length,
      barreiras_fechadas: barreirasFechadas,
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
