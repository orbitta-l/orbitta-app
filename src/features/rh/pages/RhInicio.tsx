// Visão geral do RH: painel escuro da marca com o próximo passo, a rota dos
// quatro passos na horizontal e o que a plataforma precisa da empresa.

import { Link } from "react-router-dom";
import { ArrowRight, Check, FileText, Layers, ListChecks, UserPlus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { Carregando } from "@/shared/ui/Pagina";
import { JornadaRh, OrbitaDecorativa } from "../components/JornadaRh";
import { useProgressoRh } from "../hooks";
import type { IdPasso } from "../progresso";

const DETALHE: Record<IdPasso, { icone: LucideIcon; texto: string; acao: string }> = {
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

export default function RhInicio() {
  const { empresa } = useAuth();
  const { carregando, passos, proximo, concluidos } = useProgressoRh();

  return (
    <JornadaRh>
      {carregando ? (
        <Carregando />
      ) : (
        <div className="space-y-14">
          <section className="relative overflow-hidden rounded-3xl bg-marca-noite px-6 py-8 text-white sm:px-8 sm:py-10 md:px-12 md:py-14">
            <OrbitaDecorativa className="pointer-events-none absolute -right-10 -top-10 hidden h-80 w-80 opacity-80 lg:block" />
            <div className="relative max-w-2xl">
              <p className="font-subtitulo text-base text-marca-cobre">{empresa?.nome}</p>
              <h1 className="mt-3 font-titulo text-2xl leading-snug md:text-3xl">Base de carreira da empresa</h1>
              <p className="mt-4 text-sm leading-relaxed text-marca-nevoa">
                Os documentos da empresa viram modelos de cargo com competências que têm fonte. Com eles, os líderes acompanham o
                desenvolvimento de cada liderado no trabalho real.
              </p>

              <div className="mt-8 rounded-2xl bg-white/10 p-5 sm:p-6">
                {proximo ? (
                  <>
                    <p className="text-xs font-medium uppercase tracking-wider text-marca-cobre">
                      Próximo passo · {concluidos} de {passos.length} concluídos
                    </p>
                    <p className="mt-2 text-xl font-semibold">{proximo.titulo}</p>
                    <p className="mt-1 text-sm text-marca-nevoa">{DETALHE[proximo.id].texto}</p>
                    <Button asChild size="lg" variant="destaque" className="mt-5 w-full gap-2 sm:w-auto">
                      <Link to={proximo.rota}>
                        {DETALHE[proximo.id].acao}
                        <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-xl font-semibold">Configuração concluída</p>
                    <p className="mt-1 text-sm text-marca-nevoa">
                      Os líderes já podem criar os times e cadastrar os liderados. Volte aqui sempre que um cargo mudar.
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby="titulo-rota">
            <h2 id="titulo-rota" className="font-subtitulo text-xl">A rota da configuração</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-4 md:gap-4">
              {passos.map((passo, i) => {
                const { icone: Icone, texto } = DETALHE[passo.id];
                const concluido = passo.situacao === "concluido";
                const atual = passo.situacao === "atual";
                return (
                  <li key={passo.id} className="relative">
                    {i < passos.length - 1 && (
                      <span
                        className={cn("absolute left-12 right-0 top-6 hidden h-px md:block", concluido ? "bg-primary" : "bg-border")}
                        aria-hidden="true"
                      />
                    )}
                    <Link to={passo.rota} className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre">
                      <span
                        className={cn(
                          "relative flex h-12 w-12 items-center justify-center rounded-full border-2 bg-background",
                          concluido && "border-primary bg-primary text-primary-foreground",
                          atual && "border-marca-cobre text-foreground",
                          passo.situacao === "pendente" && "border-border text-muted-foreground",
                        )}
                      >
                        {concluido ? (
                          <Check className="h-5 w-5" strokeWidth={2} aria-label="Concluído" />
                        ) : (
                          <Icone className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                        )}
                      </span>
                      <p className="mt-4 text-xs text-muted-foreground">Passo {passo.numero}</p>
                      <p className="font-medium group-hover:text-primary">{passo.titulo}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
                      <p className="mt-2 text-xs font-medium text-foreground/70">{passo.resumo}</p>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          <section aria-labelledby="titulo-precisa" className="grid gap-6 md:grid-cols-2">
            <h2 id="titulo-precisa" className="sr-only">O que a plataforma precisa da empresa</h2>
            <div className="rounded-2xl border-2 border-primary/20 p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">O mínimo</p>
              <p className="mt-2 text-lg font-medium">Missão e valores</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Com eles, os modelos de cargo saem da Classificação Brasileira de Ocupações (CBO), das habilidades da SFIA e dos valores da empresa.
              </p>
            </div>
            <div className="rounded-2xl border border-dashed p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Opcional</p>
              <p className="mt-2 text-lg font-medium">Descrições de cargo e plano de carreira</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Quando existem, têm prioridade e deixam os modelos mais próximos da realidade da empresa.
              </p>
            </div>
          </section>
        </div>
      )}
    </JornadaRh>
  );
}
