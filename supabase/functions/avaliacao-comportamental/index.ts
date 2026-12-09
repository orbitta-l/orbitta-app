// RI11 (RF10): avaliação comportamental do líder na primeira avaliação.
// A autoavaliação do liderado é só técnica: comportamento é avaliado pelo
// líder, pelo que ele observou no dia a dia, sem rascunho da IA.
// "carregar": competências comportamentais do modelo com a rubrica e a
// situação da autoavaliação técnica.
// "concluir": grava as notas ("ainda não observei" não vira nota baixa), gera
// as evidências e recalcula a maturidade.

import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco, exigir } from "../_shared/erros.ts";
import { exigirLiderDe, exigirModelo, recalcularMaturidade } from "../_shared/carreira.ts";
import { FORCA, type Nivel } from "../_shared/dominio/maturidade.ts";
import { cicloAtual } from "../_shared/ciclos.ts";
import { gerarJson } from "../_shared/ia.ts";
import { ESQUEMA_RASCUNHO, mensagemDoRascunho, rascunhoSemAjudas, SISTEMA_RASCUNHO, validarRascunho } from "../_shared/dominio/rascunho.ts";

const NIVEIS = ["M1", "M2", "M3", "M4"];

servir("avaliacao-comportamental", { perfis: ["lider"] }, async ({ corpo, pessoa, admin }) => {
  const acao = corpo.acao === "concluir" ? "concluir" : "carregar";
  const lideradoId = texto(corpo, "pessoa_id", "o liderado");
  await exigirLiderDe(admin, pessoa.id, lideradoId);

  const modelo = await exigirModelo(admin, lideradoId);
  const comportamentais = modelo.competencias.filter((c) => c.tipo === "comportamental");
  exigir(comportamentais.length > 0, "O modelo deste cargo não tem competências comportamentais.");

  // Ciclo trimestral em andamento (ADR 0015); sem ciclo aberto, o "inicial".
  const ciclo = await cicloAtual(admin, lideradoId);
  const { data: atual } = await admin
    .from("avaliacoes_comportamentais")
    .select("id, status, notas, concluida_em, comentario")
    .eq("pessoa_id", lideradoId)
    .eq("ciclo", ciclo)
    .maybeSingle();

  // Rascunho da IA a partir dos registros de ajuda (RF10); o líder ajusta e confirma.
  if (corpo.acao === "sugerir") {
    const competenciasDoRascunho = comportamentais.map((c) => ({ id: c.id, nome: c.nome, rubrica: c.rubrica }));
    const { data: ajudas } = await admin
      .from("evidencias")
      .select("descricao")
      .eq("pessoa_id", lideradoId)
      .eq("tipo", "ajuda")
      .order("criado_em", { ascending: false })
      .limit(30);
    if (!ajudas?.length) return { notas: rascunhoSemAjudas(competenciasDoRascunho), ajudas: 0 };
    const bruto = await gerarJson({
      admin,
      empresaId: pessoa.empresa_id,
      funcionalidade: "rascunho-comportamental",
      tarefa: "julgamento",
      sistema: SISTEMA_RASCUNHO,
      mensagem: mensagemDoRascunho(competenciasDoRascunho, ajudas as { descricao: string }[]),
      esquema: ESQUEMA_RASCUNHO,
      maxTokens: 2000,
    });
    return { notas: validarRascunho(bruto, competenciasDoRascunho), ajudas: ajudas.length };
  }

  if (acao === "carregar") {
    const { data: liderado } = await admin.from("pessoas").select("nome, vinculo").eq("id", lideradoId).single();
    // Autoavaliação técnica deste ciclo e do anterior, só para leitura do líder:
    // a parte técnica vem de evidências; o líder avalia só o comportamental (regra 7).
    const { data: autos } = await admin
      .from("autoavaliacoes")
      .select("ciclo, status, respostas, concluida_em")
      .eq("pessoa_id", lideradoId)
      .order("criado_em", { ascending: false })
      .limit(5);
    const auto = (autos ?? []).find((a) => a.ciclo === ciclo) ?? null;
    const anterior = (autos ?? []).find((a) => a.ciclo !== ciclo && a.status === "concluida") ?? null;
    const tecnicas = new Map(modelo.competencias.filter((c) => c.tipo === "tecnica").map((c) => [c.id, c.nome]));
    const { data: nomesExtras } = await admin.from("competencias").select("id, nome").in(
      "id",
      [...new Set([auto, anterior].flatMap((a) => (Array.isArray(a?.respostas) ? a!.respostas : [])).map((r) => (r as { competencia_id?: string }).competencia_id).filter((id): id is string => !!id && !tecnicas.has(id)))],
    );
    for (const c of nomesExtras ?? []) tecnicas.set(c.id as string, c.nome as string);
    const respostasDe = (a: typeof auto) =>
      (Array.isArray(a?.respostas) ? a!.respostas : [])
        .map((r) => r as { competencia_id?: string; nivel?: string | null })
        .filter((r) => typeof r.competencia_id === "string")
        .map((r) => ({ competencia: tecnicas.get(r.competencia_id!) ?? "Competência", nivel: r.nivel ?? null }))
        .sort((x, y) => x.competencia.localeCompare(y.competencia, "pt-BR"));
    const declaradas = (Array.isArray(auto?.respostas) ? auto.respostas : []).filter(
      (r) => typeof (r as { competencia_id?: unknown })?.competencia_id === "string" && (r as { nivel?: unknown }).nivel,
    ).length;
    return {
      liderado: { id: lideradoId, nome: liderado?.nome ?? "", vinculo: liderado?.vinculo ?? null, cargo: modelo.cargo },
      competencias: comportamentais.map((c) => ({ id: c.id, nome: c.nome, especializacao: c.especializacao, peso: c.peso, rubrica: c.rubrica })),
      autoavaliacao: { status: auto?.status ?? "pendente", declaradas },
      ciclo,
      tecnica: {
        atual: auto ? { ciclo: auto.ciclo, status: auto.status, respostas: respostasDe(auto) } : null,
        anterior: anterior ? { ciclo: anterior.ciclo, status: anterior.status, respostas: respostasDe(anterior) } : null,
      },
      avaliacao: atual ?? null,
    };
  }

  if (atual?.status === "concluida") throw new ErroHttp(409, "Esta avaliação comportamental já foi concluída.");

  // concluir
  const notas = Array.isArray(corpo.notas) ? (corpo.notas as { competencia_id?: unknown; nivel?: unknown }[]) : [];
  const porCompetencia = new Map<string, Nivel | null>();
  for (const n of notas) {
    if (typeof n.competencia_id !== "string") continue;
    if (n.nivel === null || NIVEIS.includes(String(n.nivel))) porCompetencia.set(n.competencia_id, (n.nivel as Nivel) ?? null);
  }
  exigir(
    comportamentais.every((c) => porCompetencia.has(c.id)),
    "Escolha um nível ou \"ainda não observei\" em todas as competências.",
  );

  const { data: registro, error: erroAval } = await admin
    .from("avaliacoes_comportamentais")
    .upsert(
      {
        empresa_id: pessoa.empresa_id,
        pessoa_id: lideradoId,
        lider_id: pessoa.id,
        ciclo,
        notas: comportamentais.map((c) => ({ competencia_id: c.id, nivel: porCompetencia.get(c.id) })),
        status: "concluida",
        concluida_em: new Date().toISOString(),
        // Comentário opcional para o liderado; vai na notificação de conclusão.
        comentario: typeof corpo.comentario === "string" && corpo.comentario.trim() ? corpo.comentario.trim().slice(0, 500) : null,
      },
      { onConflict: "pessoa_id,ciclo" },
    )
    .select("id")
    .single();
  erroDoBanco(erroAval, "Não foi possível concluir a avaliação");

  await admin.from("evidencias").delete().eq("origem_tipo", "avaliacao_comportamental").eq("origem_id", registro!.id);
  const observadas = comportamentais.filter((c) => porCompetencia.get(c.id));
  if (observadas.length) {
    const { error } = await admin.from("evidencias").insert(
      observadas.map((c) => ({
        empresa_id: pessoa.empresa_id,
        pessoa_id: lideradoId,
        competencia_id: c.id,
        tipo: "avaliacao_comportamental",
        forca: FORCA.avaliacao_comportamental,
        nivel: porCompetencia.get(c.id),
        origem_tipo: "avaliacao_comportamental",
        origem_id: registro!.id,
        descricao: `Avaliação comportamental do líder: ${c.nome}`,
      })),
    );
    erroDoBanco(error, "Não foi possível gravar as evidências da avaliação");
  }

  const calculou = await recalcularMaturidade(admin, lideradoId, pessoa.empresa_id);
  return { ok: true, primeira_avaliacao_concluida: calculou };
});
