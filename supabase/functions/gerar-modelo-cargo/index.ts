// RI04: gera o rascunho do modelo de um cargo real, a partir dos documentos do
// RH, da ocupação CBO do cargo e das habilidades SFIA. Cada competência chega
// com peso sugerido (1 a 3), fontes verificadas e rubrica M1 a M4. O RH edita
// os cards e aprova na plataforma.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { gerarJson } from "../_shared/ia.ts";
import { carregarMaterialRh, documentosParaPrompt, referenciasParaPrompt } from "../_shared/contexto-rh.ts";
import { ESQUEMA_MODELO, type ModeloGerado, NIVEIS, validarModeloGerado } from "../_shared/dominio/modelo.ts";

const SISTEMA = `Você monta o modelo de um cargo real de uma empresa de tecnologia: as competências técnicas e comportamentais esperadas, com uma rubrica de ações observáveis.

Regras:
- Use só competências sustentadas por fontes: um trecho dos documentos da empresa, a ocupação CBO do cargo ou uma habilidade ou comportamento SFIA da lista. Não invente fontes.
- Fonte "documento": "referencia" é o id do documento e "trecho" é uma frase copiada literalmente dele (8 a 200 caracteres). Fonte "cbo" ou "sfia": "referencia" é o código da lista e "trecho" é null.
- Entre 6 e 12 competências, com ao menos 2 comportamentais. Reaproveite o nome de uma competência do catálogo da empresa quando for a mesma coisa.
- Peso: 3 = essencial (o documento do cargo pede explicitamente ou a CBO descreve como atividade central); 2 = importante; 1 = complementar. Explique em "justificativa_peso".
- Rubrica: para cada nível (M1 a M4), uma ou duas ações que um líder consegue observar no trabalho do dia a dia ou num card do quadro. M1 é o início no cargo, M4 é a referência para o próximo nível. Nunca descreva um nível como falta ou nota baixa; descreva o que a pessoa faz.
- Escreva em português, sem emojis.`;

async function salvarRascunho(
  doUsuario: SupabaseClient,
  empresaId: string,
  cargoId: string,
  modelo: ModeloGerado,
): Promise<string> {
  const { data: ultima } = await doUsuario
    .from("modelos_cargo")
    .select("versao")
    .eq("cargo_id", cargoId)
    .order("versao", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: criado, error } = await doUsuario
    .from("modelos_cargo")
    .insert({
      empresa_id: empresaId,
      cargo_id: cargoId,
      versao: (ultima?.versao ?? 0) + 1,
      status: "rascunho",
      gerado_por_ia: true,
      resumo: modelo.resumo,
    })
    .select("id")
    .single();
  erroDoBanco(error, "Não foi possível criar o rascunho");
  const modeloId = criado!.id as string;

  try {
    // Catálogo: cria as competências novas e reaproveita as que já existem.
    const { error: erroCatalogo } = await doUsuario.from("competencias").upsert(
      modelo.competencias.map((c) => ({ empresa_id: empresaId, nome: c.nome, tipo: c.tipo, descricao: c.descricao })),
      { onConflict: "empresa_id,nome", ignoreDuplicates: true },
    );
    erroDoBanco(erroCatalogo, "Não foi possível atualizar o catálogo de competências");

    const { data: catalogo, error: erroLeitura } = await doUsuario
      .from("competencias")
      .select("id, nome")
      .in("nome", modelo.competencias.map((c) => c.nome));
    erroDoBanco(erroLeitura, "Não foi possível ler o catálogo de competências");
    const idPorNome = new Map((catalogo ?? []).map((c) => [c.nome as string, c.id as string]));

    const { data: cards, error: erroCards } = await doUsuario
      .from("modelo_competencias")
      .insert(
        modelo.competencias.map((c, ordem) => ({
          empresa_id: empresaId,
          modelo_cargo_id: modeloId,
          competencia_id: idPorNome.get(c.nome),
          peso: c.peso,
          ordem,
          justificativa_peso: c.justificativa_peso || null,
          fontes: c.fontes,
        })),
      )
      .select("id, competencia_id");
    erroDoBanco(erroCards, "Não foi possível criar os cards do modelo");

    const cardPorCompetencia = new Map((cards ?? []).map((c) => [c.competencia_id as string, c.id as string]));
    const rubricas = modelo.competencias.flatMap((c) =>
      NIVEIS.map((nivel) => ({
        empresa_id: empresaId,
        modelo_competencia_id: cardPorCompetencia.get(idPorNome.get(c.nome)!),
        nivel,
        acao_observavel: c.rubrica[nivel],
      }))
    );
    const { error: erroRubricas } = await doUsuario.from("rubricas").insert(rubricas);
    erroDoBanco(erroRubricas, "Não foi possível criar as rubricas");
  } catch (erro) {
    await doUsuario.from("modelos_cargo").delete().eq("id", modeloId);
    throw erro;
  }

  return modeloId;
}

servir("gerar-modelo-cargo", { perfis: ["rh"] }, async ({ corpo, pessoa, doUsuario, admin }) => {
  const cargoId = texto(corpo, "cargo_id", "o cargo");

  const { data: cargo, error } = await doUsuario
    .from("cargos")
    .select("id, nome, nivel_ordem, descricao, areas(nome), referencias_publicas(codigo, titulo, descricao)")
    .eq("id", cargoId)
    .maybeSingle();
  erroDoBanco(error, "Não foi possível ler o cargo");
  if (!cargo) throw new ErroHttp(404, "Cargo não encontrado.");

  const cbo = cargo.referencias_publicas as unknown as { codigo: string; titulo: string; descricao: string } | null;
  if (!cbo) throw new ErroHttp(400, "Escolha a ocupação CBO do cargo antes de gerar o modelo.");

  const { data: rascunho } = await doUsuario
    .from("modelos_cargo")
    .select("id")
    .eq("cargo_id", cargoId)
    .eq("status", "rascunho")
    .maybeSingle();
  if (rascunho) throw new ErroHttp(409, "Este cargo já tem um rascunho. Edite-o ou descarte antes de gerar outro.");

  const [{ data: empresa }, { data: catalogo }, material] = await Promise.all([
    doUsuario.from("empresas").select("nome, missao, valores").single(),
    doUsuario.from("competencias").select("nome, tipo").order("nome"),
    carregarMaterialRh(doUsuario),
  ]);

  const area = (cargo.areas as unknown as { nome: string } | null)?.nome;
  const sfia = material.referencias.filter((r) => r.tipo !== "cbo");
  const mensagem = [
    `Cargo: ${cargo.nome} (nível ${cargo.nivel_ordem} na carreira da empresa${area ? `, área ${area}` : ""}).`,
    cargo.descricao ? `Descrição do cargo: ${cargo.descricao}` : "",
    `Ocupação CBO do cargo: ${cbo.codigo} ${cbo.titulo}. ${cbo.descricao}`,
    `Empresa: ${empresa?.nome ?? ""}. Missão: ${empresa?.missao ?? "não informada"}. Valores: ${empresa?.valores ?? "não informados"}.`,
    `Catálogo de competências da empresa: ${(catalogo ?? []).map((c) => `${c.nome} (${c.tipo})`).join("; ") || "vazio"}.`,
    `Habilidades e comportamentos SFIA disponíveis:\n${referenciasParaPrompt(sfia)}`,
    material.documentos.length ? `Documentos da empresa:\n${documentosParaPrompt(material.documentos)}` : "A empresa ainda não enviou documentos.",
  ].filter(Boolean).join("\n\n");

  const bruto = await gerarJson({
    admin,
    empresaId: pessoa.empresa_id,
    funcionalidade: "gerar-modelo-cargo",
    tarefa: "julgamento",
    // Só documentos da empresa e referências públicas, sem dados de pessoas.
    contemDadosPessoais: false,
    sistema: SISTEMA,
    mensagem,
    esquema: ESQUEMA_MODELO,
  });

  const validacao = validarModeloGerado(bruto, material.contexto);
  if (!validacao.ok) {
    console.error(`gerar-modelo-cargo: modelo rejeitado (${validacao.erros.length} erros)`);
    throw new ErroHttp(422, `A IA não montou um modelo com fontes válidas. Tente de novo. Detalhes: ${validacao.erros.slice(0, 3).join("; ")}`);
  }

  const modeloId = await salvarRascunho(doUsuario, pessoa.empresa_id, cargoId, validacao.modelo);
  return { modelo_id: modeloId, avisos: validacao.avisos };
});
