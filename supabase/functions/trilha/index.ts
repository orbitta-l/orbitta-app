// RF18 a RF20: ações da trilha.
// Liderado: montar (ou atualizar) a própria trilha, marcar o passo feito,
// pausar, retomar e pedir ajuste de uma etapa.
// Líder: responder a um pedido de ajuste (manter a etapa ou trocá-la).
// A comprovação por card acontece na sincronização do quadro (sincronizar-jira).

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { servir, texto, textoOpcional } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { exigirLiderDe } from "../_shared/carreira.ts";
import { atualizarTrilhas, timeDoLiderado } from "../_shared/trilha.ts";
import { type Passo, proximoPasso } from "../_shared/dominio/trilha.ts";

interface Etapa {
  id: string;
  pessoa_id: string;
  empresa_id: string;
  status: string;
  passo: Passo;
}

async function carregarEtapa(admin: SupabaseClient, id: string): Promise<Etapa> {
  const { data, error } = await admin.from("etapas").select("id, pessoa_id, empresa_id, status, passo").eq("id", id).maybeSingle();
  erroDoBanco(error, "Não foi possível carregar a etapa");
  if (!data) throw new ErroHttp(404, "Etapa não encontrada.");
  return data as Etapa;
}

async function mudarEtapa(admin: SupabaseClient, id: string, campos: Record<string, unknown>) {
  const { error } = await admin.from("etapas").update(campos).eq("id", id);
  if (error?.code === "23514") throw new ErroHttp(409, "A trilha já tem 3 etapas ativas. Pause uma antes de retomar outra.");
  erroDoBanco(error, "Não foi possível atualizar a etapa");
}

async function completar(admin: SupabaseClient, empresaId: string, pessoaId: string) {
  const timeId = await timeDoLiderado(admin, pessoaId);
  if (!timeId) throw new ErroHttp(400, "Você ainda não está em um time. Peça ao seu líder técnico para cadastrar você.");
  return atualizarTrilhas(admin, empresaId, timeId, [pessoaId]);
}

servir("trilha", { perfis: ["liderado", "lider"] }, async ({ corpo, pessoa, admin }) => {
  const acao = texto(corpo, "acao", "a ação");

  if (acao === "responder-ajuste") {
    if (!pessoa.perfis.includes("lider")) throw new ErroHttp(403, "Só o líder técnico responde a um pedido de ajuste.");
    const etapa = await carregarEtapa(admin, texto(corpo, "etapa_id", "a etapa"));
    await exigirLiderDe(admin, pessoa.id, etapa.pessoa_id);
    if (etapa.status !== "ajuste_pedido") throw new ErroHttp(409, "Esta etapa não tem pedido de ajuste.");
    if (corpo.manter === true) {
      await mudarEtapa(admin, etapa.id, { status: "ativa", ajuste_motivo: null });
      return { ok: true };
    }
    // Trocar: a etapa sai da trilha (fica pausada) e outra entra no lugar.
    await mudarEtapa(admin, etapa.id, { status: "pausada" });
    return completar(admin, etapa.empresa_id, etapa.pessoa_id);
  }

  if (!pessoa.perfis.includes("liderado")) throw new ErroHttp(403, "Só o liderado mexe na própria trilha.");
  if (acao === "montar") return completar(admin, pessoa.empresa_id, pessoa.id);

  const etapa = await carregarEtapa(admin, texto(corpo, "etapa_id", "a etapa"));
  if (etapa.pessoa_id !== pessoa.id) throw new ErroHttp(403, "Esta etapa não é da sua trilha.");
  if (etapa.status === "comprovada") throw new ErroHttp(409, "Esta etapa já foi comprovada.");
  const agora = new Date().toISOString();

  switch (acao) {
    case "avancar": {
      if (etapa.status !== "ativa") throw new ErroHttp(409, "Retome a etapa antes de avançar.");
      const proximo = proximoPasso(etapa.passo);
      if (!proximo) throw new ErroHttp(409, "O último passo fecha sozinho quando um card comprova a etapa.");
      await mudarEtapa(admin, etapa.id, { passo: proximo, ultimo_avanco_em: agora });
      return { ok: true, passo: proximo };
    }
    case "pausar":
      await mudarEtapa(admin, etapa.id, { status: "pausada" });
      return { ok: true };
    case "retomar":
      if (etapa.status !== "pausada") throw new ErroHttp(409, "Esta etapa não está pausada.");
      await mudarEtapa(admin, etapa.id, { status: "ativa", ultimo_avanco_em: agora });
      return { ok: true };
    case "pedir-ajuste": {
      const motivo = textoOpcional(corpo, "motivo");
      if (!motivo) throw new ErroHttp(400, "Conte em uma frase o que precisa mudar nesta etapa.");
      await mudarEtapa(admin, etapa.id, { status: "ajuste_pedido", ajuste_motivo: motivo.slice(0, 300) });
      return { ok: true };
    }
    default:
      throw new ErroHttp(400, "Ação desconhecida.");
  }
});
