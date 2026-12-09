// Foto de perfil no bucket privado fotos-perfil, caminho fixo
// {empresa}/{pessoa}.webp (migração 20261210000000). Toda a empresa lê; só a
// própria pessoa grava. As URLs são assinadas por 1 hora.

import { supabase } from "@/lib/supabaseClient";

const BUCKET = "fotos-perfil";
const VALIDADE_S = 3600;

async function meuCaminho(): Promise<string> {
  const { data, error } = await supabase.rpc("minha_sessao");
  if (error || !data) throw new Error("Não foi possível identificar a sua conta.");
  const s = data as { pessoa: { id: string }; empresa: { id: string } };
  return `${s.empresa.id}/${s.pessoa.id}.webp`;
}

export async function enviarFoto(foto: Blob): Promise<void> {
  const caminho = await meuCaminho();
  const envio = await supabase.storage.from(BUCKET).upload(caminho, foto, { upsert: true, contentType: "image/webp", cacheControl: "60" });
  if (envio.error) throw new Error("Não foi possível enviar a foto. Tente de novo.");
  const marca = await supabase.rpc("definir_minha_foto", { p_tem_foto: true });
  if (marca.error) throw new Error("A foto subiu, mas não foi possível salvá-la no perfil. Tente de novo.");
}

export async function removerFoto(): Promise<void> {
  const caminho = await meuCaminho();
  const marca = await supabase.rpc("definir_minha_foto", { p_tem_foto: false });
  if (marca.error) throw new Error("Não foi possível remover a foto. Tente de novo.");
  await supabase.storage.from(BUCKET).remove([caminho]);
}

/** Caminho da minha foto (ou null), lido da própria pessoa. */
export async function caminhoDaMinhaFoto(pessoaId: string): Promise<string | null> {
  const { data, error } = await supabase.from("pessoas").select("foto_path").eq("id", pessoaId).maybeSingle();
  if (error) return null;
  return (data as { foto_path: string | null } | null)?.foto_path ?? null;
}

/** URLs assinadas por caminho; caminhos que não existem ficam de fora. */
export async function urlsDasFotos(caminhos: string[]): Promise<Record<string, string>> {
  if (!caminhos.length) return {};
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(caminhos, VALIDADE_S);
  if (error || !data) return {};
  return Object.fromEntries(data.filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl]));
}
