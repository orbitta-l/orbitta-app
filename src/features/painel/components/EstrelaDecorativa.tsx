// Estrela decorativa do Início do liderado: só enfeite do tema espaço. Os
// pontos acendem com o número de conquistas (nunca apagam) e não representam
// nenhuma competência em particular; os dados ficam nos gráficos.

import type { SVGProps } from "react";

const PONTOS = [
  [50, 14], [78, 26], [88, 52], [76, 78], [50, 88], [24, 78], [12, 52], [22, 26],
  [64, 8], [92, 36], [92, 68], [36, 92], [8, 68], [8, 36], [36, 8], [64, 92],
];

/** Posição e tamanho opcionais (x, y, width, height), para usar dentro de outro SVG. */
type Posicao = Pick<SVGProps<SVGSVGElement>, "x" | "y" | "width" | "height">;

export function EstrelaDecorativa({ acesas, className, ...posicao }: { acesas: number; className?: string } & Posicao) {
  const n = Math.min(acesas, PONTOS.length);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" {...posicao}>
      <circle cx="50" cy="50" r="30" fill="none" stroke="#CFD0CE" strokeOpacity="0.2" strokeWidth="0.6" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="#CFD0CE" strokeOpacity="0.12" strokeWidth="0.6" />
      {PONTOS.map(([x, y], i) => (
        <g key={i}>
          {i < n && <line x1="50" y1="50" x2={x} y2={y} stroke="#E09F7D" strokeOpacity="0.25" strokeWidth="0.5" />}
          <circle cx={x} cy={y} r={i < n ? 2.6 : 1.4} fill={i < n ? "#E09F7D" : "#CFD0CE"} fillOpacity={i < n ? 1 : 0.35} />
        </g>
      ))}
      <circle cx="50" cy="50" r={8 + Math.min(n, 12) * 0.4} fill="#E09F7D" fillOpacity="0.18" />
      <circle cx="50" cy="50" r="6" fill="#E09F7D" />
    </svg>
  );
}
