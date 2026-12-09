// Reduz a imagem escolhida para o quadrado central em 256x256 WebP, no navegador,
// antes de enviar (o bucket aceita até 1 MB).

import { LADO_DA_FOTO, recorteQuadrado } from "./foto";

export async function reduzirParaWebp(arquivo: Blob): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo);
  const { x, y, lado } = recorteQuadrado(imagem.width, imagem.height);
  const canvas = document.createElement("canvas");
  canvas.width = LADO_DA_FOTO;
  canvas.height = LADO_DA_FOTO;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível preparar a imagem.");
  ctx.drawImage(imagem, x, y, lado, lado, 0, 0, LADO_DA_FOTO, LADO_DA_FOTO);
  imagem.close();
  return new Promise((resolver, rejeitar) =>
    canvas.toBlob((blob) => (blob ? resolver(blob) : rejeitar(new Error("Não foi possível preparar a imagem."))), "image/webp", 0.85),
  );
}
