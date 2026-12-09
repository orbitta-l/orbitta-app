import { describe, expect, it } from "vitest";
import { recorteQuadrado, validarFoto } from "./foto";

const arquivo = (tipo: string, bytes: number) => ({ type: tipo, size: bytes });

describe("validarFoto", () => {
  it("aceita jpg, png e webp até 5 MB", () => {
    expect(validarFoto(arquivo("image/jpeg", 2_000_000))).toBeNull();
    expect(validarFoto(arquivo("image/png", 5 * 1024 * 1024))).toBeNull();
    expect(validarFoto(arquivo("image/webp", 10))).toBeNull();
  });

  it("recusa outro tipo e arquivo grande, com mensagem clara", () => {
    expect(validarFoto(arquivo("image/gif", 10))).toBe("Use uma imagem JPG, PNG ou WebP.");
    expect(validarFoto(arquivo("application/pdf", 10))).toBe("Use uma imagem JPG, PNG ou WebP.");
    expect(validarFoto(arquivo("image/jpeg", 5 * 1024 * 1024 + 1))).toBe("A imagem passa de 5 MB. Escolha uma menor.");
  });
});

describe("recorteQuadrado", () => {
  it("pega o quadrado central da imagem", () => {
    expect(recorteQuadrado(800, 600)).toEqual({ x: 100, y: 0, lado: 600 });
    expect(recorteQuadrado(600, 900)).toEqual({ x: 0, y: 150, lado: 600 });
    expect(recorteQuadrado(500, 500)).toEqual({ x: 0, y: 0, lado: 500 });
  });
});
