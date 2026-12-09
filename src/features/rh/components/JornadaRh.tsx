// Navegação comum da área do RH: uma faixa na cor do tema do RH (cobre) com os
// quatro passos (onde a pessoa está, o que já fez e o que vem depois). Cada
// página monta o próprio cabeçalho e o próprio layout abaixo dela.

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useProgressoRh } from "../hooks";
import type { IdPasso, Passo } from "../progresso";

function PilulaPasso({ passo, nesteTela }: { passo: Passo; nesteTela: boolean }) {
  const concluido = passo.situacao === "concluido";
  return (
    <Link
      to={passo.rota}
      aria-current={nesteTela ? "step" : undefined}
      className={cn(
        "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-marca-cobre",
        nesteTela ? "border-tema-ativo bg-tema-ativo text-tema-ativo-texto shadow-sm" : "border-transparent bg-card text-foreground hover:border-tema-ativo/40",
      )}
    >
      <span
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
          nesteTela && "bg-tema-ativo-texto text-tema-ativo",
          !nesteTela && concluido && "bg-marca-cobre text-marca-preto",
          !nesteTela && !concluido && "border text-muted-foreground",
        )}
      >
        {concluido && !nesteTela ? <Check className="h-3 w-3" strokeWidth={2.5} aria-label="Concluído" /> : passo.numero}
      </span>
      <span className="whitespace-nowrap font-medium">{passo.titulo}</span>
    </Link>
  );
}

export function JornadaRh({ passo, children }: { passo?: IdPasso; children: ReactNode }) {
  const { empresa } = useAuth();
  const { passos, proximo } = useProgressoRh();
  const passoDaTela = passos.find((p) => p.id === passo);
  const mostrarProximo = passoDaTela?.situacao === "concluido" && proximo && proximo.id !== passo;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-2 sm:px-6">
      <nav
        aria-label="Passos da configuração"
        className="sobre-tema relative mb-8 flex flex-col gap-3 overflow-hidden rounded-3xl bg-gradient-to-br from-tema to-tema-2 p-4 text-tema-texto shadow-sm sm:px-6 md:flex-row md:items-center md:justify-between"
      >
        <svg viewBox="0 0 200 80" className="pointer-events-none absolute -right-6 -top-10 h-40 w-96 text-tema-texto" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">
          <ellipse cx="120" cy="40" rx="90" ry="22" strokeOpacity="0.12" strokeWidth="0.6" />
          <ellipse cx="120" cy="40" rx="60" ry="14" strokeOpacity="0.16" strokeWidth="0.6" strokeDasharray="2 4" />
          <circle cx="182" cy="31" r="2" className="fill-tema-brilho" stroke="none" />
        </svg>
        <Link to="/rh" className="relative font-subtitulo text-base text-tema-texto hover:underline">
          Configuração da empresa{empresa?.nome ? ` · ${empresa.nome}` : ""}
        </Link>
        {/* No celular os passos rolam na horizontal, sem quebrar em várias linhas. */}
        <ol className="relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {passos.map((p, i) => (
            <li key={p.id} className="flex shrink-0 items-center gap-2">
              <PilulaPasso passo={p} nesteTela={p.id === passo} />
              {i < passos.length - 1 && <span className="hidden h-px w-4 bg-tema-texto/30 sm:block" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </nav>

      {children}

      {mostrarProximo && (
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed p-6">
          <p className="text-sm text-muted-foreground">
            Este passo está concluído. Próximo: <span className="font-medium text-foreground">{proximo.titulo}</span>.
          </p>
          <Button asChild className="gap-2">
            <Link to={proximo.rota}>
              Continuar
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

/** Desenho de órbita decorativo da marca (sem texto por cima). */
export function OrbitaDecorativa({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" focusable="false">
      <circle cx="100" cy="100" r="16" fill="#E09F7D" />
      <circle cx="100" cy="100" r="44" fill="none" stroke="#CFD0CE" strokeOpacity="0.35" strokeWidth="1" />
      <circle cx="100" cy="100" r="70" fill="none" stroke="#CFD0CE" strokeOpacity="0.25" strokeWidth="1" />
      <circle cx="100" cy="100" r="94" fill="none" stroke="#CFD0CE" strokeOpacity="0.15" strokeWidth="1" />
      <circle cx="144" cy="100" r="5" fill="#FFFFFF" />
      <circle cx="51" cy="149" r="4" fill="#CFD0CE" />
      <circle cx="166" cy="38" r="3.5" fill="#E09F7D" />
      <circle cx="20" cy="70" r="3" fill="#CFD0CE" />
    </svg>
  );
}
