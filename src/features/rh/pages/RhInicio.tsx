// Visão geral do RH, centro da navegação da área (sem barra lateral): faixa
// baixa com a empresa e o progresso, a rota dos quatro passos como conteúdo
// principal (cada passo abre a sua tela) e o que a plataforma precisa da empresa.

import { useAuth } from "@/context/AuthContext";
import { Carregando } from "@/shared/ui/Pagina";
import { JornadaRh, OrbitaDecorativa } from "../components/JornadaRh";
import { RotaConfiguracao } from "../components/RotaConfiguracao";
import { useProgressoRh } from "../hooks";

export default function RhInicio() {
  const { empresa } = useAuth();
  const { carregando, passos, proximo, concluidos } = useProgressoRh();

  return (
    <JornadaRh>
      {carregando ? (
        <Carregando />
      ) : (
        <div className="space-y-10">
          <section className="relative overflow-hidden rounded-2xl bg-marca-noite px-6 py-5 text-white md:px-8">
            <OrbitaDecorativa className="pointer-events-none absolute -right-6 top-1/2 hidden h-32 w-32 -translate-y-1/2 opacity-60 md:block" />
            <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:pr-28">
              <div className="min-w-0">
                <p className="font-subtitulo text-sm text-marca-nevoa">{empresa?.nome}</p>
                <h1 className="mt-1 font-titulo text-xl leading-snug">Base de carreira da empresa</h1>
                <p className="mt-1 max-w-2xl text-sm text-marca-nevoa">
                  Os documentos da empresa viram modelos de cargo com competências que têm fonte.
                </p>
              </div>
              <p className="shrink-0 text-sm text-marca-nevoa">
                {proximo ? (
                  <>
                    <span className="text-lg font-semibold text-white">{concluidos}</span> de {passos.length} passos concluídos
                  </>
                ) : (
                  <span className="font-semibold text-white">Configuração concluída</span>
                )}
              </p>
            </div>
          </section>

          <section aria-labelledby="titulo-rota">
            <div className="mb-8 text-center">
              <h2 id="titulo-rota" className="font-subtitulo text-xl">A rota da configuração</h2>
              <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
                {proximo
                  ? "Escolha um passo para abrir a tela dele. O destacado é o próximo a fazer."
                  : "Os líderes já podem criar os times e cadastrar os liderados. Volte aqui sempre que um cargo mudar."}
              </p>
            </div>
            <RotaConfiguracao passos={passos} />
          </section>

          <section aria-labelledby="titulo-precisa" className="grid gap-3 md:grid-cols-2">
            <h2 id="titulo-precisa" className="sr-only">O que a plataforma precisa da empresa</h2>
            <div className="rounded-2xl border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">O mínimo</p>
              <p className="mt-1 font-medium">Missão e valores</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Com eles, os modelos de cargo saem da Classificação Brasileira de Ocupações (CBO), das habilidades da SFIA e dos valores da empresa.
              </p>
            </div>
            <div className="rounded-2xl border border-dashed p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Opcional</p>
              <p className="mt-1 font-medium">Descrições de cargo e plano de carreira</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Quando existem, têm prioridade e deixam os modelos mais próximos da realidade da empresa.
              </p>
            </div>
          </section>
        </div>
      )}
    </JornadaRh>
  );
}
