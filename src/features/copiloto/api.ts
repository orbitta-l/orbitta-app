// Copiloto (RF24): a pergunta e até 3 trocas anteriores vão à Edge Function
// "copiloto"; nada é guardado no navegador nem no banco (só o registro de uso).

import { db } from "@/shared/lib/supabase";
import { invocarFuncao, TEMPO_IA_MS } from "@/shared/lib/invokeFunction";
import type { Troca } from "./copiloto";

export interface LinkDaFonte {
  rotulo: string;
  url: string | null;
  pessoaId: string | null;
}

export interface RespostaCopiloto {
  intencao: string;
  afirmacoes: { texto: string; links: LinkDaFonte[] }[];
  sem_dados: boolean;
}

export const perguntar = (pergunta: string, historico: Troca[]) =>
  invocarFuncao<RespostaCopiloto>("copiloto", { pergunta, historico }, TEMPO_IA_MS);

export interface ItemParaHoje {
  chave: string;
  texto: string;
  link: string;
}

const DIAS_PARADO = 14;

/**
 * "Para hoje" do Início: avaliações pendentes do ciclo e etapas de trilha sem
 * avanço há 14 dias (RF17). Pessoas em ordem alfabética.
 */
export async function carregarParaHoje(liderados: { id: string; nome: string }[]): Promise<ItemParaHoje[]> {
  if (!liderados.length) return [];
  const ids = liderados.map((l) => l.id);
  const nome = new Map(liderados.map((l) => [l.id, l.nome]));
  const limite = new Date(Date.now() - DIAS_PARADO * 86_400_000).toISOString();
  const [ciclos, etapas] = await Promise.all([
    db.from("ciclos_avaliacao").select("pessoa_id, status, ciclo").in("pessoa_id", ids).in("status", ["aberto", "autoavaliacao_feita"]),
    db.from("etapas").select("id, pessoa_id, tecnologia, ultimo_avanco_em").in("pessoa_id", ids).eq("status", "ativa").lt("ultimo_avanco_em", limite),
  ]);
  const itens: (ItemParaHoje & { pessoa: string })[] = [];
  // Antes da migração dos ciclos a tabela não existe: a lista só fica sem avaliações.
  for (const c of ciclos.error ? [] : ciclos.data ?? []) {
    const p = nome.get(c.pessoa_id) ?? "";
    itens.push({
      chave: `ciclo-${c.pessoa_id}`,
      pessoa: p,
      texto: c.status === "autoavaliacao_feita" ? `Avaliar ${p}: a autoavaliação do ciclo ${c.ciclo} está pronta` : `${p} ainda não fez a autoavaliação do ciclo ${c.ciclo}`,
      link: c.status === "autoavaliacao_feita" ? `/lider/avaliacoes/${c.pessoa_id}` : "/lider/avaliacoes",
    });
  }
  for (const e of etapas.error ? [] : etapas.data ?? []) {
    const p = nome.get(e.pessoa_id) ?? "";
    itens.push({ chave: `etapa-${e.id}`, pessoa: p, texto: `Desenvolvimento parado: etapa de ${e.tecnologia} de ${p} sem avanço há mais de ${DIAS_PARADO} dias`, link: `/lider/time/${e.pessoa_id}` });
  }
  return itens.sort((a, b) => a.pessoa.localeCompare(b.pessoa, "pt-BR")).map(({ pessoa: _p, ...i }) => i);
}
