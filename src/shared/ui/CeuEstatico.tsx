// Fundo estrelado estático em SVG (identidade visual: sem canvas nem partículas).
// Posições fixas, decorativo, sem texto por cima direto.

const ESTRELAS = [
  [12, 18, 1.2], [28, 72, 0.8], [44, 12, 1], [61, 40, 0.7], [77, 22, 1.3], [90, 64, 0.9],
  [8, 88, 0.7], [35, 92, 1.1], [52, 78, 0.8], [70, 90, 1], [95, 8, 0.8], [83, 45, 0.6],
  [20, 45, 0.6], [58, 60, 0.5], [40, 32, 0.5], [66, 8, 0.6], [5, 60, 0.9], [97, 85, 0.7],
];

export function CeuEstatico({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      {ESTRELAS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r * 0.35} fill={i % 5 === 0 ? "#E09F7D" : "#CFD0CE"} fillOpacity={i % 3 === 0 ? 0.9 : 0.45} />
      ))}
    </svg>
  );
}
