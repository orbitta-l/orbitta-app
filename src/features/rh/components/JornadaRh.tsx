// Moldura comum da área do RH, que não tem barra lateral: no topo, o perfil da
// empresa (conta e saída). Nas telas de cada passo, uma faixa fina com a volta
// à configuração e os quatro passos em pílulas. Cada página monta o próprio
// conteúdo abaixo dela.

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Logo } from "@/shared/ui/Logo";
import { useProgressoRh } from "../hooks";
import type { IdPasso, Passo } from "../progresso";
import { PerfilEmpresa } from "./PerfilEmpresa";

function PilulaPasso({ passo, nesteTela }: { passo: Passo; nesteTela: boolean }) {
  const concluido = passo.situacao === "concluido";
  return (
    <Link
      to={passo.rota}
      aria-current={nesteTela ? "step" : undefined}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-marca-cobre",
        nesteTela ? "bg-gradient-to-br from-tema to-tema-2 font-medium text-tema-texto" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
          nesteTela && "bg-tema-texto text-tema",
          !nesteTela && concluido && "bg-tema text-tema-texto",
          !nesteTela && !concluido && "border",
        )}
      >
        {concluido && !nesteTela ? <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-label="Concluído" /> : passo.numero}
      </span>
      <span className="whitespace-nowrap">{passo.titulo}</span>
    </Link>
  );
}

export function JornadaRh({ passo, children }: { passo?: IdPasso; children: ReactNode }) {
  const { passos, proximo } = useProgressoRh();
  const passoDaTela = passos.find((p) => p.id === passo);
  const mostrarProximo = passoDaTela?.situacao === "concluido" && proximo && proximo.id !== passo;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <PerfilEmpresa className="max-w-[min(20rem,70vw)]" />
        <Logo cor="azul" className="hidden h-6 w-28 sm:block" />
      </header>

      {passo && (
        <nav
          aria-label="Passos da configuração"
          className="mt-4 flex flex-col gap-2 border-b pb-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <Link
            to="/rh"
            className="inline-flex items-center gap-1.5 self-start rounded-full py-1 pr-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-marca-cobre"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Configuração da empresa
          </Link>
          {/* No celular os passos rolam na horizontal, sem quebrar em várias linhas. */}
          <ol className="-mx-4 flex items-center gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {passos.map((p) => (
              <li key={p.id} className="shrink-0">
                <PilulaPasso passo={p} nesteTela={p.id === passo} />
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className={passo ? "mt-8" : "mt-6"}>{children}</div>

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

/** Cabeçalho de uma tela de passo: ícone na cor do RH, título e descrição curta. */
export function TituloPasso({
  icone: Icone,
  titulo,
  descricao,
  children,
  className,
}: {
  icone: LucideIcon;
  titulo: string;
  descricao?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-6", className)}>
      <div className="flex min-w-0 items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-tema to-tema-2 text-tema-texto">
          <Icone className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h1 className="font-titulo text-2xl leading-snug">{titulo}</h1>
          {descricao && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{descricao}</p>}
        </div>
      </div>
      {children}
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
