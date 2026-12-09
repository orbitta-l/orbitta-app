// Álbum de talentos (RF29, RF30): figurinhas pela função album_da_empresa()
// (só conquistas); abrir e guardar avisam o liderado.

import { db, garantir } from "@/shared/lib/supabase";
import { type Figurinha, paraFigurinha } from "./album";

export async function carregarAlbum(): Promise<Figurinha[]> {
  const linhas = garantir(await db.rpc("album_da_empresa"), "Não foi possível carregar o álbum");
  return (linhas as unknown as Parameters<typeof paraFigurinha>[0][]).map(paraFigurinha);
}

export async function verFigurinha(pessoaId: string): Promise<void> {
  garantir(await db.rpc("ver_figurinha", { p_pessoa: pessoaId }), "Não foi possível abrir a figurinha");
}

export async function guardarFigurinha(pessoaId: string, guardar: boolean): Promise<void> {
  garantir(await db.rpc("guardar_figurinha", { p_pessoa: pessoaId, p_guardar: guardar }), "Não foi possível guardar a figurinha");
}
