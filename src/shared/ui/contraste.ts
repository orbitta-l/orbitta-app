// Contraste WCAG entre duas cores HSL no formato dos tokens do CSS ("227 60% 9%").
// Os tokens do tema escuro ficam aqui e em src/index.css (.dark) com os mesmos
// números; o teste garante 4,5:1 ou mais em todo par de texto.

function rgb(hsl: string): [number, number, number] {
  const [h, s, l] = hsl.replace(/%/g, "").split(/\s+/).map(Number);
  const sat = s / 100;
  const luz = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(luz, 1 - luz);
  const f = (n: number) => luz - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

function luminancia(hsl: string): number {
  const [r, g, b] = rgb(hsl).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

/** Tokens do tema escuro (docs/identidade-visual.md). Mesmos valores do .dark em src/index.css. */
export const TOKENS_ESCURO = {
  background: "227 60% 9%", // noite
  foreground: "0 0% 100%",
  card: "228 45% 14%",
  muted: "228 35% 20%",
  mutedForeground: "90 2% 81%", // névoa
  border: "228 30% 26%",
  primary: "219 98% 77%", // azul claro #8BB4FE, da escala escura dos gráficos
  primaryForeground: "227 60% 9%",
} as const;
