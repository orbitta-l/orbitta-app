// Notificações dentro da plataforma (ADR 0015). Leitura e "marcar como lida"
// só da própria pessoa (RLS); quem cria é o banco (gatilhos e rotina diária).

import { db, garantir } from "@/shared/lib/supabase";

export interface Notificacao {
  id: string;
  tipo: string;
  titulo: string;
  texto: string;
  link: string | null;
  criada_em: string;
  lida_em: string | null;
}

export async function listarNotificacoes(pessoaId: string): Promise<Notificacao[]> {
  const r = await db
    .from("notificacoes")
    .select("id, tipo, titulo, texto, link, criada_em, lida_em")
    .eq("pessoa_id", pessoaId)
    .order("criada_em", { ascending: false })
    .limit(30);
  // Antes da migração a tabela não existe: o sino só fica vazio.
  if (r.error?.code === "42P01" || r.error?.code === "PGRST205") return [];
  return garantir(r, "Não foi possível carregar as notificações") as Notificacao[];
}

export async function marcarComoLida(ids: string[]): Promise<void> {
  if (!ids.length) return;
  garantir(await db.from("notificacoes").update({ lida_em: new Date().toISOString() }).in("id", ids).select("id"), "Não foi possível marcar como lida");
}
