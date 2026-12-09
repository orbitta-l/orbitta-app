// Mapa da rota: o liderado no centro, as etapas ocupando a trilha como planetas
// em órbita (uma por órbita, na ordem de prioridade) e as etapas comprovadas
// como pontos de luz no anel de fora. O progresso é mostrado em passos (4
// pontos), nunca em porcentagem; nada aqui mede a pessoa (regra 11).

import { cn } from "@/lib/utils";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";
import { PASSOS, type EtapaDaTrilha } from "../api";

const CX = 210;
const CY = 180;
const ORBITAS = [62, 102, 142];
const ANGULOS = [-150, -25, 140];
const ANEL_LUZES = 160;
const COBRE = "#E09F7D";

const polar = (r: number, graus: number) => {
  const a = (graus * Math.PI) / 180;
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
};

function Planeta({
  etapa,
  indice,
  selecionada,
  aoSelecionar,
  reduzido,
}: {
  etapa: EtapaDaTrilha;
  indice: number;
  selecionada: boolean;
  aoSelecionar: (id: string) => void;
  reduzido: boolean;
}) {
  const { x, y } = polar(ORBITAS[indice], ANGULOS[indice]);
  const acima = y < CY;
  const feitos = PASSOS.findIndex((p) => p.id === etapa.passo);
  const tracejado = etapa.origem !== "barreira";
  const passoAtual = PASSOS[feitos]?.rotulo ?? "";

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`Etapa de ${etapa.tecnologia}, passo atual: ${passoAtual}`}
      aria-pressed={selecionada}
      className="cursor-pointer outline-none [&:focus-visible_.anel-foco]:opacity-100"
      onClick={() => aoSelecionar(etapa.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          aoSelecionar(etapa.id);
        }
      }}
    >
      <line
        x1={CX}
        y1={CY}
        x2={x}
        y2={y}
        className="stroke-primary"
        strokeOpacity={selecionada ? 0.55 : 0.25}
        strokeWidth={1}
        strokeDasharray={tracejado ? "3 4" : undefined}
      />
      {!reduzido && (
        <circle r={2} fill={COBRE}>
          <animateMotion dur={`${3 + indice}s`} repeatCount="indefinite" path={`M ${CX} ${CY} L ${x} ${y}`} />
        </circle>
      )}
      <circle cx={x} cy={y} r={27} fill="none" stroke={COBRE} strokeWidth={1.5} className={cn("anel-foco transition-opacity duration-200", selecionada ? "opacity-100" : "opacity-0")} />
      <circle
        cx={x}
        cy={y}
        r={20}
        className="fill-card stroke-primary"
        strokeWidth={selecionada ? 2 : 1.2}
        strokeDasharray={etapa.status === "ajuste_pedido" ? "4 3" : undefined}
      />
      <text x={x} y={y + 4} textAnchor="middle" className="fill-primary font-titulo" fontSize={11}>
        {etapa.tecnologia.slice(0, 2).toUpperCase()}
      </text>
      <text x={x} y={acima ? y - 42 : y + 40} textAnchor="middle" className="fill-foreground" fontSize={12} fontWeight={500}>
        {etapa.tecnologia}
      </text>
      <g aria-hidden="true">
        {PASSOS.map((p, i) => (
          <circle
            key={p.id}
            cx={x - 15 + i * 10}
            cy={acima ? y - 31 : y + 51}
            r={2.6}
            className={i < feitos ? "fill-primary" : "fill-none stroke-primary"}
            fill={i === feitos ? COBRE : undefined}
            stroke={i === feitos ? COBRE : undefined}
            strokeWidth={0.8}
            strokeOpacity={i > feitos ? 0.4 : 1}
          />
        ))}
      </g>
    </g>
  );
}

export function MapaDaRota({
  ocupando,
  comprovadas,
  recentes,
  selecionada,
  aoSelecionar,
}: {
  /** Etapas ativas ou com ajuste pedido, já na ordem de prioridade (no máximo 3). */
  ocupando: EtapaDaTrilha[];
  comprovadas: EtapaDaTrilha[];
  /** Ids das etapas comprovadas desde a última visita: acendem com halo. */
  recentes: Set<string>;
  selecionada: string | null;
  aoSelecionar: (id: string) => void;
}) {
  const reduzido = useMovimentoReduzido();
  const luzes = comprovadas.slice(0, 24);
  const passoLuz = 360 / Math.max(luzes.length, 12);

  return (
    <svg viewBox="0 0 420 360" className="h-auto w-full" role="group" aria-label="Mapa da sua rota: etapas em órbita e pontos de luz das etapas comprovadas">
      {/* Anel das luzes e órbitas */}
      <circle cx={CX} cy={CY} r={ANEL_LUZES} fill="none" className="stroke-primary" strokeOpacity={0.1} strokeDasharray="1 6" strokeLinecap="round" />
      {ORBITAS.map((r) => (
        <circle key={r} cx={CX} cy={CY} r={r} fill="none" className="stroke-primary" strokeOpacity={0.12} />
      ))}
      {!reduzido && (
        <g>
          <animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur="48s" repeatCount="indefinite" />
          <circle cx={CX + ORBITAS[1]} cy={CY} r={2.2} className="fill-primary" fillOpacity={0.35} />
          <circle cx={CX - ORBITAS[2]} cy={CY} r={1.6} className="fill-primary" fillOpacity={0.25} />
        </g>
      )}

      {/* Pontos de luz: uma etapa comprovada, um ponto que acende e não apaga */}
      {luzes.map((e, i) => {
        const { x, y } = polar(ANEL_LUZES, -90 + i * passoLuz);
        const nova = recentes.has(e.id);
        return (
          <g key={e.id}>
            <title>{`${e.tecnologia}: etapa comprovada`}</title>
            {nova && (
              <circle cx={x} cy={y} r={6} fill={COBRE} className="animate-halo motion-reduce:animate-none [transform-box:fill-box] origin-center" />
            )}
            <circle cx={x} cy={y} r={4} fill={COBRE} className={cn(nova && "animate-acender motion-reduce:animate-none [transform-box:fill-box] origin-center")} />
          </g>
        );
      })}

      {/* Vagas livres na trilha */}
      {ORBITAS.map((r, i) => {
        if (ocupando[i]) return null;
        const { x, y } = polar(r, ANGULOS[i]);
        return <circle key={`vaga-${i}`} cx={x} cy={y} r={12} fill="none" className="stroke-primary" strokeOpacity={0.3} strokeDasharray="2 3" />;
      })}

      {ocupando.slice(0, 3).map((etapa, i) => (
        <Planeta key={etapa.id} etapa={etapa} indice={i} selecionada={selecionada === etapa.id} aoSelecionar={aoSelecionar} reduzido={reduzido} />
      ))}

      {/* O liderado: estrela em formação no centro */}
      <g aria-hidden="true">
        <circle cx={CX} cy={CY} r={28} fill={COBRE} fillOpacity={0.12} />
        <circle cx={CX} cy={CY} r={20} fill={COBRE} fillOpacity={0.18} className="animate-cintilar motion-reduce:animate-none" />
        <circle cx={CX} cy={CY} r={11} fill={COBRE} />
        <path d={`M ${CX - 17} ${CY} H ${CX + 17} M ${CX} ${CY - 17} V ${CY + 17}`} stroke={COBRE} strokeWidth={1} strokeLinecap="round" />
      </g>
      <text x={CX} y={CY + 44} textAnchor="middle" className="fill-foreground font-titulo" fontSize={11}>
        Você
      </text>
    </svg>
  );
}
