// Converte a descrição do Jira (Atlassian Document Format, API v3) em texto
// simples, uma linha por parágrafo, para o leitor do bloco. A linha horizontal
// do editor vira "---".

interface NoAdf {
  type?: string;
  text?: string;
  content?: NoAdf[];
}

const BLOCOS = new Set(["paragraph", "heading", "listItem", "codeBlock", "blockquote", "panel"]);

function linhasDe(no: NoAdf, linhas: string[], atual: { texto: string }): void {
  if (no.type === "text") {
    atual.texto += no.text ?? "";
    return;
  }
  if (no.type === "hardBreak") {
    linhas.push(atual.texto);
    atual.texto = "";
    return;
  }
  if (no.type === "rule") {
    if (atual.texto) linhas.push(atual.texto);
    linhas.push("---");
    atual.texto = "";
    return;
  }
  for (const filho of no.content ?? []) linhasDe(filho, linhas, atual);
  if (no.type && BLOCOS.has(no.type)) {
    linhas.push(atual.texto);
    atual.texto = "";
  }
}

export function textoDoAdf(descricao: unknown): string {
  if (typeof descricao === "string") return descricao;
  if (!descricao || typeof descricao !== "object") return "";
  const linhas: string[] = [];
  const atual = { texto: "" };
  linhasDe(descricao as NoAdf, linhas, atual);
  if (atual.texto) linhas.push(atual.texto);
  return linhas.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
