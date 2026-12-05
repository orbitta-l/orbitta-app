// Utilitários de texto usados pelas regras de domínio.
// TypeScript puro: roda nas Edge Functions (Deno) e nos testes (Vitest).

const EMOJI = /\p{Extended_Pictographic}️?/gu;

/** Remove emojis de um texto (regra "sem emojis", RNF07). */
export function removerEmojisDoTexto(texto: string): string {
  return texto.replace(EMOJI, "").replace(/[ \t]{2,}/g, " ").trim();
}

/** Remove emojis de todas as strings de um valor JSON. */
export function removerEmojis<T>(valor: T): T {
  if (typeof valor === "string") return removerEmojisDoTexto(valor) as T;
  if (Array.isArray(valor)) return valor.map((item) => removerEmojis(item)) as T;
  if (valor && typeof valor === "object") {
    return Object.fromEntries(
      Object.entries(valor as Record<string, unknown>).map(([chave, item]) => [chave, removerEmojis(item)]),
    ) as T;
  }
  return valor;
}

/** Normaliza para comparar trechos: minúsculas, sem acento, espaços simples. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Verdadeiro se o trecho citado aparece no documento (ignorando acentos, caixa e espaços). */
export function trechoExiste(documento: string, trecho: string): boolean {
  const alvo = normalizar(trecho);
  return alvo.length >= 8 && normalizar(documento).includes(alvo);
}
