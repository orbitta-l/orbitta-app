// RI01 e RI02: extrai o texto dos documentos enviados pelo RH e pede à IA uma
// proposta de missão, valores e cargos reais, cada item com o trecho de origem.
// Nada é gravado além do texto extraído: o RH confere e confirma na tela.

import { extractText, getDocumentProxy } from "npm:unpdf";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { servir } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { gerarJson } from "../_shared/ia.ts";
import { carregarMaterialRh, documentosParaPrompt, referenciasParaPrompt } from "../_shared/contexto-rh.ts";
import { ESQUEMA_PROPOSTA, validarProposta } from "../_shared/dominio/documentos.ts";

const SISTEMA = `Você lê documentos internos de uma empresa (missão, valores, descrições de cargo, plano de carreira) e propõe, para o RH conferir:
- a missão e os valores da empresa, como estão escritos nos documentos;
- os cargos que existem de fato na empresa, com a ordem do nível (1 = cargo de entrada, como estágio) e a área.

Regras:
- Use só o que está escrito nos documentos. Se a missão, os valores ou um cargo não aparecem, não invente: devolva null ou deixe o cargo de fora.
- Toda fonte do tipo "documento" traz em "referencia" o id do documento e em "trecho" uma frase copiada literalmente dele, de 8 a 200 caracteres.
- Para cada cargo, escolha em "cbo_codigo" a ocupação CBO mais próxima da lista de referências, pelo conteúdo do trabalho e não pelo nome. Estágio usa a ocupação da área de destino. Se nenhuma servir, devolva null.
- Escreva em português, sem emojis.`;

async function extrairPendentes(doUsuario: SupabaseClient): Promise<{ titulo: string; status: string; erro: string | null }[]> {
  const { data: pendentes, error } = await doUsuario
    .from("documentos_rh")
    .select("id, titulo, arquivo_path, tipo_arquivo")
    .neq("status_extracao", "lido");
  erroDoBanco(error, "Não foi possível listar os documentos");

  const resultado = [];
  for (const doc of pendentes ?? []) {
    let texto: string | null = null;
    let erro: string | null = null;
    try {
      const { data: arquivo, error: erroArquivo } = await doUsuario.storage.from("documentos-rh").download(doc.arquivo_path);
      if (erroArquivo || !arquivo) throw new Error("arquivo não encontrado");

      if (doc.tipo_arquivo === "application/pdf") {
        const pdf = await getDocumentProxy(new Uint8Array(await arquivo.arrayBuffer()));
        texto = (await extractText(pdf, { mergePages: true })).text as string;
      } else {
        texto = await arquivo.text();
      }
      texto = texto.replace(/\u0000/g, "").trim();
      if (texto.length < 20) throw new Error("sem texto legível (PDF escaneado?)");
    } catch (e) {
      erro = `Não foi possível ler o arquivo: ${e instanceof Error ? e.message : "erro desconhecido"}.`;
    }

    const { error: erroUpdate } = await doUsuario
      .from("documentos_rh")
      .update(erro ? { status_extracao: "erro", erro, texto: null } : { status_extracao: "lido", erro: null, texto })
      .eq("id", doc.id);
    erroDoBanco(erroUpdate, "Não foi possível salvar o texto do documento");
    resultado.push({ titulo: doc.titulo, status: erro ? "erro" : "lido", erro });
  }
  return resultado;
}

servir("ler-documentos-rh", { perfis: ["rh"] }, async ({ pessoa, doUsuario, admin }) => {
  const extraidos = await extrairPendentes(doUsuario);
  const material = await carregarMaterialRh(doUsuario);

  if (material.documentos.length === 0) {
    return { extraidos, proposta: null, avisos: ["Envie ao menos um documento legível para a leitura."] };
  }

  const cbo = material.referencias.filter((r) => r.tipo === "cbo");
  try {
    const bruto = await gerarJson({
      admin,
      empresaId: pessoa.empresa_id,
      funcionalidade: "ler-documentos-rh",
      tarefa: "julgamento",
      // Só documentos da empresa e referências públicas, sem dados de pessoas.
      contemDadosPessoais: false,
      sistema: SISTEMA,
      mensagem: `Ocupações CBO disponíveis:\n${referenciasParaPrompt(cbo)}\n\nDocumentos:\n${documentosParaPrompt(material.documentos)}`,
      esquema: ESQUEMA_PROPOSTA,
    });
    const { proposta, avisos } = validarProposta(bruto, material.contexto);
    return { extraidos, proposta, avisos };
  } catch (erro) {
    // Sem IA configurada, o RH segue preenchendo a conferência à mão.
    if (erro instanceof ErroHttp && erro.status === 503) {
      return { extraidos, proposta: null, avisos: [erro.message, "Preencha missão, valores e cargos à mão na conferência."] };
    }
    throw erro;
  }
});
