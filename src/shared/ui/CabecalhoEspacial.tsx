// Cabeçalho na cor do tema do perfil (src/shared/ui/tema.ts) com uma ilustração espacial em traço fino (planeta com anel,
// satélite, lua, cometa e uma órbita com um ponto viajando). A ilustração fica
// à direita e se dissolve antes do texto: texto nunca fica sobre o céu
// (docs/identidade-visual.md, Contraste). O movimento é de ambiente, lento, só
// em transform e opacidade, e para com "reduzir movimento".

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMovimentoReduzido } from "./useMovimentoReduzido";

// Cores do traço e do brilho vêm do tema do perfil (src/index.css).
const NEVOA = "hsl(var(--tema-traco))";
const COBRE = "hsl(var(--tema-brilho))";

// Brilhos em cruz: [x, y, tamanho, atraso em s].
const BRILHOS: [number, number, number, number][] = [
  [250, 40, 5, 0], [330, 186, 4, 1.4], [470, 28, 4, 2.2], [575, 150, 5, 0.8], [395, 200, 3, 3], [520, 110, 3, 1.9],
];
// Pontos fixos do céu: [x, y, raio].
const PONTOS: [number, number, number][] = [
  [210, 120, 1], [280, 90, 0.8], [300, 150, 1.1], [360, 30, 0.9], [455, 175, 1], [505, 70, 0.8], [560, 200, 1], [590, 40, 0.9], [420, 140, 0.7],
];
const ORBITA = "M 170 178 C 260 120, 470 110, 620 150";

function Ilustracao() {
  const reduzido = useMovimentoReduzido();
  const flutuar = "animate-flutuar motion-reduce:animate-none [transform-box:fill-box] origin-center";
  return (
    <svg viewBox="160 0 460 220" className="h-full w-full" preserveAspectRatio="xMaxYMid meet" aria-hidden="true" focusable="false">
      {PONTOS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={NEVOA} fillOpacity={0.5} />
      ))}
      {BRILHOS.map(([x, y, t, atraso], i) => (
        <g key={i} className="animate-cintilar motion-reduce:animate-none" style={{ animationDelay: `${atraso}s` }} stroke={i % 3 === 0 ? COBRE : NEVOA} strokeWidth={0.8} strokeLinecap="round">
          <line x1={x - t} y1={y} x2={x + t} y2={y} />
          <line x1={x} y1={y - t} x2={x} y2={y + t} />
        </g>
      ))}

      {/* Órbita longa com um ponto viajando */}
      <path id="cabecalho-orbita" d={ORBITA} fill="none" stroke={NEVOA} strokeOpacity={0.25} strokeWidth={0.8} strokeDasharray="2 5" />
      {!reduzido && (
        <circle r={2.4} fill={COBRE}>
          <animateMotion dur="14s" repeatCount="indefinite" path={ORBITA} />
        </circle>
      )}

      {/* Planeta com anel */}
      <g className={flutuar} fill="none" stroke={NEVOA} strokeWidth={1} strokeOpacity={0.7}>
        <circle cx={430} cy={88} r={32} />
        <path d="M 402 76 Q 430 86 458 76" strokeOpacity={0.35} />
        <path d="M 400 94 Q 430 104 460 94" strokeOpacity={0.35} />
        <ellipse cx={430} cy={88} rx={60} ry={13} transform="rotate(-16 430 88)" strokeOpacity={0.55} />
        <circle cx={485} cy={72} r={2.2} fill={COBRE} stroke="none" />
      </g>

      {/* Satélite */}
      <g className={flutuar} style={{ animationDelay: "-3s" }} fill="none" stroke={NEVOA} strokeWidth={0.9} strokeOpacity={0.65}>
        <g transform="rotate(-24 548 52)">
          <rect x={540} y={46} width={16} height={12} rx={2} />
          <rect x={512} y={48} width={24} height={8} />
          <rect x={560} y={48} width={24} height={8} />
          <path d="M 520 48 V 56 M 528 48 V 56 M 568 48 V 56 M 576 48 V 56" strokeOpacity={0.4} />
          <path d="M 536 52 H 540 M 556 52 H 560 M 548 46 V 38" />
          <circle cx={548} cy={36} r={1.6} />
        </g>
      </g>

      {/* Lua e cometa */}
      <circle cx={318} cy={58} r={9} fill="none" stroke={NEVOA} strokeWidth={0.9} strokeOpacity={0.5} className={flutuar} style={{ animationDelay: "-5s" }} />
      <g stroke={NEVOA} strokeLinecap="round" fill="none">
        <path d="M 205 70 L 248 92" strokeOpacity={0.15} strokeWidth={0.8} />
        <path d="M 225 80 L 248 92" strokeOpacity={0.35} strokeWidth={0.8} />
        <circle cx={250} cy={93} r={1.8} fill={NEVOA} fillOpacity={0.8} stroke="none" />
      </g>
    </svg>
  );
}

export function CabecalhoEspacial({
  saudacao,
  titulo,
  descricao,
  children,
  compacto = false,
  className,
}: {
  saudacao?: string;
  titulo: string;
  descricao?: string;
  children?: ReactNode;
  /** Sem espaço embaixo para um cartão sobreposto. */
  compacto?: boolean;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sobre-tema relative overflow-hidden rounded-3xl bg-gradient-to-br from-tema to-tema-2 px-6 pt-8 text-tema-texto shadow-sm sm:px-10",
        compacto ? "pb-8" : "pb-28",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[68%] sm:block"
        style={{ maskImage: "linear-gradient(to right, transparent, black 38%)", WebkitMaskImage: "linear-gradient(to right, transparent, black 38%)" }}
      >
        <Ilustracao />
      </div>
      <div className="relative max-w-xl">
        {saudacao && <p className="font-subtitulo text-base text-tema-suave">{saudacao}</p>}
        <h1 className="mt-1 font-titulo text-2xl leading-snug sm:text-3xl">{titulo}</h1>
        {descricao && <p className="mt-2 max-w-md text-sm text-tema-suave">{descricao}</p>}
        {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
      </div>
    </header>
  );
}
