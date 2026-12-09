// RF04 (ADR 0014): o liderado registra um card dele em Meus cards. Grava ou
// atualiza o registro (um por card e pessoa), extrai com a IA o tema da
// dificuldade 4 ou 5 (o texto bruto não é guardado), grava as evidências (a
// ajuda vira evidência positiva para quem ajudou) e recalcula desafios,
// trilha, comprovação de etapas e maturidade com as mesmas regras da
// sincronização. É o único caminho de escrita em registros_card.

import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { modeloDaPessoa, recalcularMaturidade } from "../_shared/carreira.ts";
import { atualizarTrilhas } from "../_shared/trilha.ts";
import { catalogoDeTecnologias, extrairTema, gravarEvidenciasDoRegistro, recalcularDesafiosDoTime } from "../_shared/registro.ts";
import {
  DIFICULDADE_ALTA,
  ErroDeRegistro,
  linhaDoRegistro,
  mensagemFinal,
  type PeriodoBarreira,
  periodoDaBarreira,
  podeRegistrar,
  tecnologiasNormalizadas,
  validarEntrada,
} from "../_shared/dominio/registro.ts";

servir("registrar-card", { perfis: ["liderado"] }, async ({ corpo, pessoa, admin }) => {
  const cardId = texto(corpo, "card_id", "o card");

  const { data: card, error: erroCard } = await admin
    .from("cards")
    .select("id, empresa_id, time_id, chave_externa, url, status, concluido_em, responsavel_id")
    .eq("id", cardId)
    .maybeSingle();
  erroDoBanco(erroCard, "Não foi possível carregar o card");
  if (!card || card.empresa_id !== pessoa.empresa_id) throw new ErroHttp(404, "Card não encontrado.");
  if (!podeRegistrar(card, pessoa.id)) throw new ErroHttp(403, "Só quem é responsável pelo card registra nele.");

  const { data: membros, error: erroMembros } = await admin.from("membros_time").select("pessoa_id").eq("time_id", card.time_id);
  erroDoBanco(erroMembros, "Não foi possível carregar o time");
  const colegas = (membros ?? []).map((m) => m.pessoa_id as string).filter((id) => id !== pessoa.id);

  let entrada;
  try {
    entrada = validarEntrada(corpo, { pessoaId: pessoa.id, colegas });
  } catch (erro) {
    if (erro instanceof ErroDeRegistro) throw new ErroHttp(400, erro.message);
    throw erro;
  }

  const catalogo = await catalogoDeTecnologias(admin);
  const agora = new Date();

  const { data: anterior, error: erroAnterior } = await admin
    .from("registros_card")
    .select("dificuldade, tema_dificuldade, impedimento_registrado, impedimento_desde, impedimento_ate")
    .eq("card_id", card.id)
    .eq("pessoa_id", pessoa.id)
    .maybeSingle();
  erroDoBanco(erroAnterior, "Não foi possível carregar o registro");

  // Tema: texto novo vai ao extrator; sem texto novo, fica o tema que já havia.
  let tema: string | null = null;
  if (entrada.dificuldade >= DIFICULDADE_ALTA) {
    tema = entrada.textoDificuldade
      ? await extrairTema(admin, pessoa.empresa_id, entrada.textoDificuldade, tecnologiasNormalizadas(entrada.tecnologias, catalogo))
      : anterior?.tema_dificuldade ?? null;
  }

  const periodo = periodoDaBarreira(
    (anterior as PeriodoBarreira | null) ?? null,
    entrada.impedimento,
    agora,
    card.status === "concluido" ? card.concluido_em : null,
  );
  const linha = linhaDoRegistro({ entrada, catalogo, tema, periodo, card, pessoaId: pessoa.id, agora });

  const { data: registro, error: erroRegistro } = await admin
    .from("registros_card")
    .upsert(linha, { onConflict: "card_id,pessoa_id" })
    .select("id")
    .single();
  erroDoBanco(erroRegistro, "Não foi possível salvar o registro");

  // Evidências: do autor (tecnologias) e de quem ajudou (colaboração).
  const modeloAutor = await modeloDaPessoa(admin, pessoa.id);
  const ajudas: { pessoaId: string; competencias: NonNullable<Awaited<ReturnType<typeof modeloDaPessoa>>>["competencias"] }[] = [];
  for (const colega of entrada.ajudas) {
    ajudas.push({ pessoaId: colega, competencias: (await modeloDaPessoa(admin, colega))?.competencias ?? [] });
  }
  await gravarEvidenciasDoRegistro(admin, {
    empresaId: pessoa.empresa_id,
    autorId: pessoa.id,
    card: { id: card.id, url: card.url, chave: card.chave_externa },
    tecnologias: linha.tecnologias,
    catalogo,
    competenciasDoAutor: modeloAutor?.competencias ?? [],
    ajudas,
  });

  // Desafios do time (RF14), trilha e comprovação (RF18 a RF20), maturidade (RF12).
  const { novos } = await recalcularDesafiosDoTime(admin, pessoa.empresa_id, card.time_id);
  const desafiosNovos = novos.filter((d) => d.pessoaId === pessoa.id).map((d) => d.tecnologia);

  let etapasComprovadas = 0;
  const recalcular = new Set<string>([pessoa.id, ...entrada.ajudas]);
  try {
    const trilhas = await atualizarTrilhas(admin, pessoa.empresa_id, card.time_id, [pessoa.id]);
    etapasComprovadas = trilhas.etapas_comprovadas;
    for (const id of trilhas.comprovaram) recalcular.add(id);
  } catch (erro) {
    // O registro já está salvo; a trilha se acerta no próximo registro ou sincronização.
    console.error(`registrar-card: trilha (${erro instanceof Error ? erro.message : erro})`);
  }
  for (const id of recalcular) await recalcularMaturidade(admin, id, pessoa.empresa_id);

  return {
    registro_id: registro!.id,
    mensagem: mensagemFinal(desafiosNovos),
    desafios_novos: desafiosNovos,
    etapas_comprovadas: etapasComprovadas,
  };
});
