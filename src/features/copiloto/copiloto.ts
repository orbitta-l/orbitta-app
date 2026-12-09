// Início do líder com o copiloto (RF24; ADR 0015): regras puras da tela.

export const SUGESTOES = [
  "Quem pode ajudar em testes?",
  "Quais desafios o time tem agora?",
  "Onde o time está travado por barreiras?",
  "Quem está com avaliação pendente?",
] as const;

/** "Bom dia" até 11h59, "Boa tarde" até 17h59, "Boa noite" no resto, pelo horário local. */
export function saudacao(agora: Date, nome: string): string {
  const h = agora.getHours();
  const periodo = h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
  const primeiro = nome.trim().split(/\s+/)[0];
  return primeiro ? `${periodo}, ${primeiro}` : periodo;
}

export interface Troca {
  pergunta: string;
  resposta: string;
}

/** Só as 3 últimas trocas vão ao backend; a conversa nunca é guardada. */
export function trocasParaEnviar(trocas: Troca[]): Troca[] {
  return trocas.slice(-3);
}
