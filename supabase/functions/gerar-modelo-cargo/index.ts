// RI04: gera o rascunho do modelo de um cargo real, a partir dos documentos do
// RH, da ocupação CBO do cargo e das habilidades SFIA. Cada competência chega
// com peso sugerido (1 a 3), fontes verificadas e rubrica M1 a M4. O RH edita
// os cards e aprova na plataforma.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { gerarJson } from "../_shared/ia.ts";
import { carregarMaterialRh, comMissaoEValores, documentosParaPrompt, referenciasParaPrompt } from "../_shared/contexto-rh.ts";
import { ESQUEMA_MODELO, type ModeloGerado, NIVEIS, validarModeloGerado } from "../_shared/dominio/modelo.ts";

const SISTEMA = `Você monta o modelo de um cargo real de uma empresa de tecnologia: as competências técnicas e comportamentais esperadas, com uma rubrica de ações observáveis.

A empresa pode ter muita ou pouca documentação. Muitas têm só a missão e os valores, sem descrição de cargos; nesse caso:
- as competências técnicas vêm da ocupação CBO do cargo e das habilidades SFIA da lista;
- as competências comportamentais vêm dos valores da empresa (cite o trecho do valor) combinados com os comportamentos SFIA;
- o nível de exigência vem da posição do cargo na trilha da empresa.
Quando houver descrição do cargo ou plano de carreira, eles têm prioridade e devem ser citados.

Regras:
- Use só competências sustentadas por fontes: um trecho dos documentos da empresa, a ocupação CBO do cargo ou uma habilidade ou comportamento SFIA da lista. Não invente fontes.
- Fonte "documento": "referencia" é o id do documento e "trecho" é uma frase copiada literalmente dele (8 a 200 caracteres). Fonte "cbo" ou "sfia": "referencia" é o código da lista e "trecho" é null.
- Entre 6 e 12 competências, com ao menos 2 comportamentais. Reaproveite o nome de uma competência do catálogo da empresa quando for a mesma coisa.
- Organize cada competência em três níveis, do mais amplo ao mais concreto, como no exemplo Desenvolvimento Web > Backend > Autenticação:
  - categoria: a área ampla do conhecimento (Desenvolvimento Web, Cloud e DevOps, Segurança da Informação);
  - especialização: a frente de trabalho dentro da categoria (Frontend, Backend, CI/CD);
  - competência: uma habilidade concreta, que dá para observar num card, com nome curto de até 4 palavras (Autenticação, APIs REST, Testes Automatizados).
  Um nome amplo como "Programação e desenvolvimento de software" é categoria, nunca competência: quebre em competências concretas.
- Use as categorias e especializações que a empresa já tem; se nenhuma servir, use as do catálogo base; só crie uma nova quando nenhuma das duas listas servir. Competências comportamentais ficam na categoria "Comportamentais" (ex.: Comportamentais > Relacionamento > Comunicação).
- Peso: 3 = essencial (o documento do cargo pede explicitamente ou a CBO descreve como atividade central); 2 = importante; 1 = complementar. Explique em "justificativa_peso".
- Rubrica: para cada nível (M1 a M4), uma ou duas ações que um líder consegue observar no trabalho do dia a dia ou num card do quadro. M1 é o início no cargo, M4 é a referência para o próximo cargo da trilha. Nunca descreva um nível como falta ou nota baixa; descreva o que a pessoa faz.
- Calibre a exigência pela posição do cargo na trilha: o cargo de entrada (estágio) corresponde aos níveis SFIA 1 e 2; os seguintes sobem um nível SFIA por degrau, até 5 no topo da trilha técnica.
- Escreva em português, sem emojis.`;

interface LinhaHierarquia {
  categoria: string;
  especializacao: string;
  competencia: string;
}

/** Agrupa as linhas em "Categoria > Especialização: competência, competência". */
function hierarquiaParaPrompt(linhas: LinhaHierarquia[]): string {
  const grupos = new Map<string, string[]>();
  for (const l of linhas) {
    const chave = `${l.categoria} > ${l.especializacao}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), l.competencia]);
  }
  return [...grupos].map(([chave, itens]) => `- ${chave}: ${itens.join(", ")}`).join("\n");
}

type CompetenciaComHierarquia = {
  nome: string;
  tipo: string;
  especializacoes: unknown;
};

function hierarquiaDaEmpresa(competencias: CompetenciaComHierarquia[]): string {
  return hierarquiaParaPrompt(
    competencias.map((c) => {
      const esp = c.especializacoes as { nome: string; categorias: { nome: string } | null } | null;
      return {
        categoria: esp?.categorias?.nome ?? "Sem categoria",
        especializacao: esp?.nome ?? "Sem especialização",
        competencia: `${c.nome} (${c.tipo})`,
      };
    }),
  );
}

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
    // Hierarquia: garante categoria e especialização de cada competência.
    const especializacaoPorChave = new Map<string, string>();
    for (const c of modelo.competencias) {
      const chave = `${c.tipo}|${c.categoria.toLowerCase()}|${c.especializacao.toLowerCase()}`;
      if (especializacaoPorChave.has(chave)) continue;
      const { data: id, error: erroHierarquia } = await doUsuario.rpc("garantir_especializacao", {
        p_tipo: c.tipo,
        p_categoria: c.categoria,
        p_especializacao: c.especializacao,
      });
      erroDoBanco(erroHierarquia, "Não foi possível organizar a categoria e a especialização");
      especializacaoPorChave.set(chave, id as string);
    }
    const especializacaoDe = (c: ModeloGerado["competencias"][number]) =>
      especializacaoPorChave.get(`${c.tipo}|${c.categoria.toLowerCase()}|${c.especializacao.toLowerCase()}`)!;

    // Catálogo: cria as competências novas e reaproveita as que já existem.
    const { error: erroCatalogo } = await doUsuario.from("competencias").upsert(
      modelo.competencias.map((c) => ({
        empresa_id: empresaId,
        nome: c.nome,
        tipo: c.tipo,
        descricao: c.descricao,
        especializacao_id: especializacaoDe(c),
      })),
      { onConflict: "empresa_id,nome", ignoreDuplicates: true },
    );
    erroDoBanco(erroCatalogo, "Não foi possível atualizar o catálogo de competências");

    const { data: catalogo, error: erroLeitura } = await doUsuario
      .from("competencias")
      .select("id, nome, especializacao_id")
      .in("nome", modelo.competencias.map((c) => c.nome));
    erroDoBanco(erroLeitura, "Não foi possível ler o catálogo de competências");
    const idPorNome = new Map((catalogo ?? []).map((c) => [c.nome as string, c.id as string]));

    // Competências que já existiam sem classificação ganham a da IA.
    for (const c of modelo.competencias) {
      const existente = (catalogo ?? []).find((x) => x.nome === c.nome);
      if (existente && !existente.especializacao_id) {
        await doUsuario.from("competencias").update({ especializacao_id: especializacaoDe(c) }).eq("id", existente.id);
      }
    }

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

  const [{ data: empresa }, { data: catalogo }, { data: base }, { data: trilha }, materialDosDocumentos] = await Promise.all([
    doUsuario.from("empresas").select("nome, missao, valores").single(),
    doUsuario
      .from("competencias")
      .select("nome, tipo, especializacoes(nome, categorias(nome))")
      .order("nome"),
    doUsuario.from("catalogo_base").select("tipo, categoria, especializacao, competencia").order("categoria"),
    doUsuario.from("cargos").select("nome, nivel_ordem").order("nivel_ordem"),
    carregarMaterialRh(doUsuario),
  ]);
  const material = comMissaoEValores(materialDosDocumentos, empresa);

  const area = (cargo.areas as unknown as { nome: string } | null)?.nome;
  const sfia = material.referencias.filter((r) => r.tipo !== "cbo");
  const trilhaTexto = (trilha ?? []).map((c) => `${c.nivel_ordem}. ${c.nome}`).join("; ");
  const mensagem = [
    `Cargo: ${cargo.nome} (nível ${cargo.nivel_ordem} na carreira da empresa${area ? `, área ${area}` : ""}).`,
    trilhaTexto ? `Trilha de cargos da empresa, do nível de entrada ao topo: ${trilhaTexto}.` : "",
    cargo.descricao ? `Descrição do cargo: ${cargo.descricao}` : "A empresa não tem descrição deste cargo.",
    `Ocupação CBO do cargo: ${cbo.codigo} ${cbo.titulo}. ${cbo.descricao}`,
    `Empresa: ${empresa?.nome ?? ""}.`,
    `Competências da empresa (categoria > especialização > competência):\n${hierarquiaDaEmpresa(catalogo ?? []) || "nenhuma ainda"}`,
    `Catálogo base (categoria > especialização > competência):\n${hierarquiaParaPrompt(
      (base ?? []).map((b) => ({ categoria: b.categoria, especializacao: b.especializacao, competencia: `${b.competencia} (${b.tipo})` })),
    )}`,
    `Habilidades e comportamentos SFIA disponíveis:\n${referenciasParaPrompt(sfia)}`,
    material.documentos.length
      ? `Documentos da empresa (cite pelo id):\n${documentosParaPrompt(material.documentos)}`
      : "A empresa não tem documentos nem missão e valores cadastrados; use só a CBO e a SFIA.",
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
    // A rubrica é longa; raciocínio baixo responde dentro do limite de 150 s
    // do Supabase. As fontes continuam conferidas em validarModeloGerado.
    raciocinio: "baixo",
  });

  const validacao = validarModeloGerado(bruto, material.contexto);
  if (!validacao.ok) {
    console.error(`gerar-modelo-cargo: modelo rejeitado (${validacao.erros.length} erros)`);
    throw new ErroHttp(422, `A IA não montou um modelo com fontes válidas. Tente de novo. Detalhes: ${validacao.erros.slice(0, 3).join("; ")}`);
  }

  const modeloId = await salvarRascunho(doUsuario, pessoa.empresa_id, cargoId, validacao.modelo);
  return { modelo_id: modeloId, avisos: validacao.avisos };
});
