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

const NIVEIS = ["M1", "M2", "M3", "M4"];

servir("avaliacao-comportamental", { perfis: ["lider"] }, async ({ corpo, pessoa, admin }) => {
  const acao = corpo.acao === "concluir" ? "concluir" : "carregar";
  const lideradoId = texto(corpo, "pessoa_id", "o liderado");
  await exigirLiderDe(admin, pessoa.id, lideradoId);

  const modelo = await exigirModelo(admin, lideradoId);
  const comportamentais = modelo.competencias.filter((c) => c.tipo === "comportamental");
  exigir(comportamentais.length > 0, "O modelo deste cargo não tem competências comportamentais.");

  const { data: atual } = await admin
    .from("avaliacoes_comportamentais")
    .select("id, status, notas, concluida_em")
    .eq("pessoa_id", lideradoId)
    .eq("ciclo", "inicial")
    .maybeSingle();

  if (acao === "carregar") {
    const { data: liderado } = await admin.from("pessoas").select("nome, vinculo").eq("id", lideradoId).single();
    const { data: auto } = await admin
      .from("autoavaliacoes")
      .select("status, respostas")
      .eq("pessoa_id", lideradoId)
      .eq("ciclo", "inicial")
      .maybeSingle();
    const declaradas = (Array.isArray(auto?.respostas) ? auto.respostas : []).filter(
      (r) => typeof (r as { competencia_id?: unknown })?.competencia_id === "string" && (r as { nivel?: unknown }).nivel,
    ).length;
    return {
      liderado: { id: lideradoId, nome: liderado?.nome ?? "", vinculo: liderado?.vinculo ?? null, cargo: modelo.cargo },
      competencias: comportamentais.map((c) => ({ id: c.id, nome: c.nome, especializacao: c.especializacao, peso: c.peso, rubrica: c.rubrica })),
      autoavaliacao: { status: auto?.status ?? "pendente", declaradas },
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
        ciclo: "inicial",
        notas: comportamentais.map((c) => ({ competencia_id: c.id, nivel: porCompetencia.get(c.id) })),
        status: "concluida",
        concluida_em: new Date().toISOString(),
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
