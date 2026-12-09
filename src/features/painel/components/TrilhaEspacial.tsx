// Topo do Início do liderado: saudação, conquistas e a trilha como um caminho no
// espaço. A estrela do liderado fica no começo; cada etapa é um planeta
// (comprovada: cobre cheio; atual: anel branco que pulsa devagar; próxima:
// contorno tracejado), sempre com o estado em texto, nunca só na cor. Na
// entrada, um foguete em traço fino percorre o caminho até a etapa atual, uma
// vez; com "reduzir movimento", ele já aparece parado lá e nada pisca. No
// celular, a trilha vira uma linha do tempo vertical. Nada de nível nem
// porcentagem (regra 11).

import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";
import {
  type EtapaDaTrilha,
  INICIO_DA_TRILHA,
  type PlanetaDaTrilha,
  type Ponto,
  caminhoEntre,
  janelaDaTrilha,
  ordemDaTrilha,
  pontosNaCurva,
  trechosDaCurva,
} from "../trilhaEspacial";
import { EstrelaDecorativa } from "./EstrelaDecorativa";

// Cores do tema do perfil (src/index.css): texto branco, névoa e cobre.
const BRANCO = "hsl(var(--tema-texto))";
const NEVOA = "hsl(var(--tema-traco))";
const COBRE = "hsl(var(--tema-brilho))";
const FUNDO = "hsl(var(--tema))";

// Céu fixo: [x, y, raio]; brilhos em cruz: [x, y, tamanho, atraso em s].
const PONTOS_DO_CEU: [number, number, number][] = [
  [140, 40, 1], [230, 96, 0.8], [330, 22, 1.1], [420, 70, 0.8], [520, 30, 1], [610, 204, 0.9], [700, 18, 1], [790, 60, 0.8], [880, 200, 1], [960, 30, 0.9], [40, 60, 0.9],
];
const BRILHOS: [number, number, number, number][] = [
  [260, 30, 5, 0], [470, 196, 4, 1.4], [650, 50, 5, 2.2], [930, 110, 4, 0.8], [90, 110, 3, 3],
];

const ROTA = "/liderado/trilha";

function rotuloAcessivel(p: PlanetaDaTrilha) {
  if (p.estado === "comprovada") return `${p.tecnologia}, etapa comprovada`;
  if (p.estado === "atual") return `${p.tecnologia}, etapa atual: ${p.rotuloDoPasso}`;
  return `${p.tecnologia}, próxima etapa`;
}

function textoDoEstado(p: PlanetaDaTrilha) {
  if (p.estado === "comprovada") return "comprovada";
  if (p.estado === "atual") return `agora: ${p.rotuloDoPasso}`;
  return "próxima";
}

const encurtar = (texto: string, max: number) => (texto.length > max ? `${texto.slice(0, max - 1)}…` : texto);

function Conquista({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <li className="rounded-full bg-white/10 px-3 py-1.5 text-sm">
      <span className="font-semibold">{valor}</span> {rotulo}
    </li>
  );
}

/** Foguete em traço fino, apontando para +x (gira com o caminho). */
function Foguete() {
  return (
    <g fill={FUNDO} stroke={BRANCO} strokeWidth={1.3} strokeLinejoin="round" strokeLinecap="round">
      <path d="M -9 -4 L 4 -4 Q 12 0 4 4 L -9 4 Z" />
      <path d="M -6 -4 L -11 -9 M -6 4 L -11 9" fill="none" />
      <circle cx={1} cy={0} r={1.6} fill="none" />
      <path d="M -11 0 L -17 0" stroke={COBRE} />
    </g>
  );
}

function Planeta({ planeta, ponto, apertado, reduzido }: { planeta: PlanetaDaTrilha; ponto: Ponto; apertado: boolean; reduzido: boolean }) {
  const { x, y } = ponto;
  const rotulo = rotuloAcessivel(planeta);
  return (
    <Link to={ROTA} aria-label={rotulo} className="group outline-none">
      <title>{rotulo}</title>
      {/* Área de toque maior que o planeta */}
      <circle cx={x} cy={y} r={26} fill="transparent" />
      {/* Contorno de foco */}
      <circle cx={x} cy={y} r={21} fill="none" stroke={COBRE} strokeWidth={2} className="opacity-0 group-focus-visible:opacity-100" />
      {planeta.estado === "comprovada" && (
        <>
          <circle cx={x} cy={y} r={13} fill={COBRE} />
          <path
            d={`M ${x - 5} ${y} L ${x - 1.5} ${y + 3.5} L ${x + 5} ${y - 3.5}`}
            fill="none"
            stroke={FUNDO}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {planeta.estado === "atual" && (
        <>
          <circle
            cx={x}
            cy={y}
            r={19}
            fill="none"
            stroke={BRANCO}
            strokeWidth={1}
            strokeOpacity={reduzido ? 0.4 : undefined}
            className={cn(!reduzido && "animate-cintilar motion-reduce:animate-none")}
          />
          <circle cx={x} cy={y} r={13} fill={FUNDO} stroke={BRANCO} strokeWidth={2} />
          <circle cx={x} cy={y} r={4} fill={BRANCO} />
        </>
      )}
      {planeta.estado === "proxima" && <circle cx={x} cy={y} r={10} fill={FUNDO} stroke={NEVOA} strokeWidth={1.2} strokeDasharray="3 3" />}
      <text x={x} y={y + 34} textAnchor="middle" fill={BRANCO} fontSize={apertado ? 13 : 15} fontWeight={500}>
        {encurtar(planeta.tecnologia, apertado ? 12 : 20)}
      </text>
      <text x={x} y={y + 50} textAnchor="middle" fill={NEVOA} fontSize={12}>
        {textoDoEstado(planeta)}
      </text>
    </Link>
  );
}

function CaminhoNoEspaco({ planetas, acesas }: { planetas: PlanetaDaTrilha[]; acesas: number }) {
  const reduzido = useMovimentoReduzido();
  const { visiveis, antes, depois } = useMemo(() => janelaDaTrilha(planetas), [planetas]);
  const { pontos, alvo, percorrido, falta } = useMemo(() => {
    const pontos = [INICIO_DA_TRILHA, ...pontosNaCurva(visiveis.length)];
    const trechos = trechosDaCurva(pontos);
    const atual = visiveis.findIndex((p) => p.estado === "atual");
    // Índice, na lista de pontos (a estrela é o 0), de até onde o caminho foi percorrido.
    const alvo = atual >= 0 ? atual + 1 : visiveis.every((p) => p.estado === "comprovada") ? visiveis.length : 0;
    return {
      pontos,
      alvo,
      percorrido: caminhoEntre(pontos, trechos, 0, alvo),
      falta: caminhoEntre(pontos, trechos, alvo, pontos.length - 1),
    };
  }, [visiveis]);
  const apertado = visiveis.length > 5;

  // Parado: um pouco antes do planeta alvo, na direção de quem vem antes dele.
  const parado = useMemo(() => {
    if (alvo === 0) return null;
    const a = pontos[alvo - 1];
    const b = pontos[alvo];
    const angulo = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    return { x: a.x + (b.x - a.x) * 0.72, y: a.y + (b.y - a.y) * 0.72, angulo };
  }, [pontos, alvo]);

  return (
    <svg viewBox="0 0 1000 220" className="mt-4 hidden h-auto w-full sm:block" role="group" aria-label="Sua trilha">
      {PONTOS_DO_CEU.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={NEVOA} fillOpacity={0.5} aria-hidden="true" />
      ))}
      {BRILHOS.map(([x, y, t, atraso], i) => (
        <g
          key={i}
          aria-hidden="true"
          className={cn(!reduzido && "animate-cintilar motion-reduce:animate-none")}
          style={{ animationDelay: `${atraso}s` }}
          stroke={i % 2 === 0 ? COBRE : NEVOA}
          strokeOpacity={reduzido ? 0.5 : undefined}
          strokeWidth={0.8}
          strokeLinecap="round"
        >
          <line x1={x - t} y1={y} x2={x + t} y2={y} />
          <line x1={x} y1={y - t} x2={x} y2={y + t} />
        </g>
      ))}

      {falta && (
        <path d={falta} fill="none" stroke={NEVOA} strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="4 7" strokeLinecap="round" aria-hidden="true" />
      )}
      {percorrido && <path d={percorrido} fill="none" stroke={COBRE} strokeWidth={2} strokeLinecap="round" aria-hidden="true" />}

      <EstrelaDecorativa acesas={acesas} x={INICIO_DA_TRILHA.x - 34} y={INICIO_DA_TRILHA.y - 34} width={68} height={68} />
      {antes > 0 && (
        <text x={INICIO_DA_TRILHA.x} y={INICIO_DA_TRILHA.y + 48} textAnchor="middle" fill={NEVOA} fontSize={12}>
          +{antes} {antes === 1 ? "comprovada" : "comprovadas"}
        </text>
      )}

      {visiveis.map((p, i) => (
        <Planeta key={p.id} planeta={p} ponto={pontos[i + 1]} apertado={apertado} reduzido={reduzido} />
      ))}
      {depois > 0 && (
        <text x={990} y={24} textAnchor="end" fill={NEVOA} fontSize={12}>
          +{depois} {depois === 1 ? "próxima" : "próximas"}
        </text>
      )}

      {parado && (
        <g data-parte="foguete" aria-hidden="true">
          {reduzido ? (
            <g transform={`translate(${parado.x} ${parado.y}) rotate(${parado.angulo})`}>
              <Foguete />
            </g>
          ) : (
            <g key={percorrido}>
              <Foguete />
              <animateMotion dur="2.5s" fill="freeze" rotate="auto" path={percorrido} keyPoints="0;0.92" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

function LinhaDoTempo({ planetas }: { planetas: PlanetaDaTrilha[] }) {
  return (
    <ol className="mt-5 space-y-1 border-l border-dashed border-white/30 pl-5 sm:hidden" aria-label="Sua trilha">
      {planetas.map((p) => (
        <li key={p.id} className="relative">
          <span
            aria-hidden="true"
            className={cn(
              "absolute -left-[1.85rem] top-3.5 h-3.5 w-3.5 rounded-full",
              p.estado === "comprovada" && "bg-marca-cobre",
              p.estado === "atual" && "border-2 border-white bg-tema",
              p.estado === "proxima" && "border border-dashed border-marca-nevoa bg-tema",
            )}
          />
          <Link
            to={ROTA}
            aria-label={rotuloAcessivel(p)}
            className="flex min-h-11 flex-col justify-center rounded-lg px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
          >
            <span className="text-sm font-medium text-white">{p.tecnologia}</span>
            <span className="text-xs text-marca-nevoa">{textoDoEstado(p)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

interface TrilhaEspacialProps {
  nome: string;
  etapas: EtapaDaTrilha[];
  conquistas: { acesas: number; etapasComprovadas: number; desafiosSuperados: number };
  autoavaliacaoPendente: boolean;
}

export function TrilhaEspacial({ nome, etapas, conquistas, autoavaliacaoPendente }: TrilhaEspacialProps) {
  const planetas = useMemo(() => ordemDaTrilha(etapas), [etapas]);
  const hoje = useMemo(() => new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }), []);
  const { acesas, etapasComprovadas, desafiosSuperados } = conquistas;

  return (
    <header className="sobre-tema relative overflow-hidden rounded-3xl bg-gradient-to-br from-tema to-tema-2 px-5 py-6 text-tema-texto shadow-sm sm:px-8 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-subtitulo text-sm first-letter:uppercase text-tema-suave">{hoje}</p>
          <h1 className="mt-1 font-titulo text-2xl leading-snug sm:text-3xl">Olá, {nome}</h1>
          <p className="mt-1 max-w-lg text-sm text-tema-suave">Sua estrela em formação. Cada etapa comprovada acende um planeta da sua trilha.</p>
        </div>
        {autoavaliacaoPendente ? (
          <Button asChild size="lg" variant="destaque" className="gap-2">
            <Link to="/liderado/autoavaliacao">
              <Rocket className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Começar a autoavaliação
            </Link>
          </Button>
        ) : (
          planetas.length > 0 && (
            <Link
              to={ROTA}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/25 px-4 text-sm outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-marca-cobre"
            >
              Ver a trilha completa
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          )
        )}
      </div>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Suas conquistas">
        <Conquista valor={acesas} rotulo={acesas === 1 ? "competência ou tecnologia com evidência" : "competências e tecnologias com evidência"} />
        <Conquista valor={etapasComprovadas} rotulo={etapasComprovadas === 1 ? "etapa comprovada" : "etapas comprovadas"} />
        <Conquista valor={desafiosSuperados} rotulo={desafiosSuperados === 1 ? "desafio superado" : "desafios superados"} />
      </ul>

      {planetas.length === 0 ? (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <EstrelaDecorativa acesas={acesas} className="h-16 w-16 shrink-0" />
          <p className="max-w-md text-sm text-tema-suave">
            Sua trilha aparece quando um card pedir mais esforço ou você marcar um interesse.{" "}
            <Link to="/liderado/cards" className="inline-flex items-center gap-1 font-medium text-tema-texto underline-offset-4 hover:underline">
              Meus cards
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </p>
        </div>
      ) : (
        <>
          <CaminhoNoEspaco planetas={planetas} acesas={acesas} />
          <LinhaDoTempo planetas={planetas} />
        </>
      )}
    </header>
  );
}
