// A rota da configuração da empresa: os quatro passos, cada um leva à sua tela.
// No computador ficam em quatro colunas, ligados por uma pequena seta; no
// celular, empilhados. Sem trilho contínuo.

import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, FileText, Layers, ListChecks, UserPlus, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { IdPasso, Passo } from "../progresso";

export const DETALHE_PASSO: Record<IdPasso, { icone: LucideIcon; texto: string; acao: string }> = {
  documentos: {
    icone: FileText,
    texto: "Envie o documento de missão e valores. Descrições de cargo e plano de carreira são opcionais.",
    acao: "Enviar documentos",
  },
  conferencia: {
    icone: ListChecks,
    texto: "Confirme a missão, os valores e os cargos da empresa, ou parta da trilha padrão de tecnologia.",
    acao: "Fazer a conferência",
  },
  modelos: {
    icone: Layers,
    texto: "Gere o modelo de cada cargo com a IA, ajuste o peso das competências e aprove.",
    acao: "Montar os modelos",
  },
  lideres: {
    icone: UserPlus,
    texto: "Convide os líderes técnicos. Cada um cria o próprio time e cadastra os liderados.",
    acao: "Convidar líderes",
  },
};

function MarcoPasso({ passo }: { passo: Passo }) {
  const { icone: Icone, texto, acao } = DETALHE_PASSO[passo.id];
  const concluido = passo.situacao === "concluido";
  const atual = passo.situacao === "atual";

  return (
    <Link
      to={passo.rota}
      aria-current={atual ? "step" : undefined}
      className="group flex h-full flex-col items-center rounded-2xl p-2 text-center outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
    >
      <span
        className={cn(
          "relative flex h-16 w-16 items-center justify-center rounded-full border-2 bg-background",
          concluido && "border-primary bg-primary text-primary-foreground",
          atual && "border-marca-cobre text-foreground",
          passo.situacao === "pendente" && "border-border text-muted-foreground",
        )}
      >
        {concluido ? (
          <Check className="h-7 w-7" strokeWidth={2} aria-label="Concluído" />
        ) : (
          <Icone className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
        )}
      </span>
      <p className="mt-4 text-xs text-muted-foreground">Passo {passo.numero}</p>
      <p className="font-medium group-hover:text-primary">{passo.titulo}</p>
      <p className="mt-1 max-w-[16rem] text-sm text-muted-foreground">{texto}</p>
      <p className="mt-2 text-xs font-medium text-foreground/70">{passo.resumo}</p>
      {atual && (
        // Aparência de botão; o passo inteiro já é o link, sem controle aninhado.
        <span className={cn(buttonVariants({ variant: "destaque", size: "sm" }), "mt-4 gap-2")}>
          {acao}
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </span>
      )}
    </Link>
  );
}

export function RotaConfiguracao({ passos }: { passos: Passo[] }) {
  return (
    <ol className="mx-auto grid max-w-5xl gap-10 md:grid-cols-4 md:gap-10">
      {passos.map((passo, i) => (
        <li key={passo.id} className="relative">
          <MarcoPasso passo={passo} />
          {/* Entre um passo e o próximo, só uma seta pequena: sem trilho contínuo. */}
          {i < passos.length - 1 && (
            <ChevronRight
              className="absolute -right-[1.875rem] top-[1.875rem] hidden h-5 w-5 text-muted-foreground md:block"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          )}
        </li>
      ))}
    </ol>
  );
}
