// Regras puras da foto de perfil: tipos aceitos, tamanho máximo antes de
// reduzir e o recorte quadrado central. A foto final é 256x256 em WebP.

export const TIPOS_DE_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const MAXIMO_BYTES = 5 * 1024 * 1024;
export const LADO_DA_FOTO = 256;

/** null quando o arquivo serve; senão, a mensagem para a pessoa. */
export function validarFoto(arquivo: { type: string; size: number }): string | null {
  if (!TIPOS_DE_FOTO.includes(arquivo.type)) return "Use uma imagem JPG, PNG ou WebP.";
  if (arquivo.size > MAXIMO_BYTES) return "A imagem passa de 5 MB. Escolha uma menor.";
  return null;
}

/** O maior quadrado no centro da imagem. */
export function recorteQuadrado(largura: number, altura: number): { x: number; y: number; lado: number } {
  const lado = Math.min(largura, altura);
  return { x: Math.round((largura - lado) / 2), y: Math.round((altura - lado) / 2), lado };
}
