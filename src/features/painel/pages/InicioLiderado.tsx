// Tela inicial do liderado: no topo, a trilha espacial (saudação, conquistas e
// as etapas como planetas, com o foguete indo até a etapa atual); embaixo, a
// própria evolução em uma grade sem buracos: ritmo de conquistas, dificuldade
// caindo por tecnologia, onde a pessoa brilha e os últimos cards. Nada de
// maturidade, nível ou porcentagem aqui (regra 11).

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Consulta } from "@/shared/ui/Pagina";
import { useMinhaEstrela } from "../hooks";
import { brilhoPorEspecializacao, dentroDoPeriodo, dificuldadePorTecnologia, ritmoPorMes } from "../graficosDoLiderado";
import { FiltroSegmentado } from "../components/GraficosFiltraveis";
import { DificuldadeCaindo, OndeVoceBrilha, RitmoDeConquistas } from "../components/GraficosDoLiderado";
import { TrilhaEspacial } from "../components/TrilhaEspacial";

type Periodo = "3" | "6" | "12";
const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: "3", rotulo: "3 meses" },
  { valor: "6", rotulo: "6 meses" },
  { valor: "12", rotulo: "12 meses" },
];

type Dados = NonNullable<ReturnType<typeof useMinhaEstrela>["data"]>;

function UltimosCards({ registros, autoavaliacaoConcluida }: { registros: Dados["registros"]; autoavaliacaoConcluida: boolean }) {
  return (
    <section aria-labelledby="titulo-ultimos-cards" className="flex h-full min-w-0 flex-col rounded-2xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="titulo-ultimos-cards" className="flex items-center gap-2 font-subtitulo text-lg">
          <NotebookPen className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
          Seus últimos cards
        </h3>
        <Button asChild variant="outline" size="sm" className="gap-2">
          <Link to="/liderado/cards">
            Meus cards
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </Button>
      </div>
      {registros.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
          <NotebookPen className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          <p className="max-w-xs text-sm text-muted-foreground">Em Meus cards, conte em menos de um minuto como foi cada card. Cada registro vira evidência, com link para o card.</p>
        </div>
      ) : (
        // A lista não define a altura da linha: rola por dentro se passar do cartão vizinho.
        <div className="relative mt-4 min-h-64 flex-1">
          <ol className="absolute inset-0 space-y-3 overflow-y-auto border-l border-border pl-5 pr-1">
            {registros.slice(0, 6).map((r) => (
              <li key={r.id} className="relative">
                <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-marca-cobre" aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {r.card && (
                    <a href={r.card.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                      {r.card.chave}
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                      <span className="sr-only">(abre em nova aba)</span>
                    </a>
                  )}
                  <span className="text-xs text-muted-foreground">{new Date(r.criado_em).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</span>
                  {r.tecnologias.map((t) => (
                    <span key={t} className="rounded-md bg-secondary px-2 py-0.5 text-xs">
                      {t}
                    </span>
                  ))}
                </div>
                {r.tema_dificuldade && <p className="mt-1 text-xs text-muted-foreground">Tema: {r.tema_dificuldade}</p>}
              </li>
            ))}
          </ol>
        </div>
      )}
      {autoavaliacaoConcluida && (
        <p className="mt-4 flex items-center gap-1 text-xs text-muted-foreground">
          Autoavaliação técnica enviada.
          <Link to="/liderado/autoavaliacao" className="inline-flex items-center gap-1 text-primary hover:underline">
            Atualizar <ArrowRight className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </p>
      )}
    </section>
  );
}

function Conteudo({ dados, nome }: { dados: Dados; nome: string }) {
  const { autoavaliacaoConcluida, evidencias, registros, barreiras, etapas } = dados;
  const [periodo, setPeriodo] = useState<Periodo>("6");
  const hoje = useMemo(() => new Date(), []);
  const meses = Number(periodo);

  const graficos = useMemo(() => {
    const noPeriodo = <T,>(lista: T[], data: (x: T) => string) => lista.filter((x) => dentroDoPeriodo(data(x), meses, hoje));
    return {
      ritmo: ritmoPorMes(evidencias, etapas, meses, hoje),
      dificuldade: dificuldadePorTecnologia(noPeriodo(registros, (r) => r.criado_em)),
      brilho: brilhoPorEspecializacao(noPeriodo(evidencias, (e) => e.criado_em)),
    };
  }, [evidencias, etapas, registros, meses, hoje]);

  const conquistas = {
    acesas: new Set(evidencias.map((e) => e.competencias?.nome ?? e.tecnologia).filter(Boolean)).size,
    etapasComprovadas: etapas.filter((e) => e.status === "comprovada").length,
    desafiosSuperados: barreiras.filter((b) => b.status === "superada").length,
  };

  return (
    <div className="space-y-6">
      <TrilhaEspacial nome={nome} etapas={etapas} conquistas={conquistas} autoavaliacaoPendente={!autoavaliacaoConcluida} />

      <section aria-labelledby="titulo-evolucao">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="titulo-evolucao" className="font-subtitulo text-xl">
            Sua evolução
          </h2>
          <FiltroSegmentado<Periodo> rotulo="Período" valor={periodo} opcoes={PERIODOS} aoMudar={setPeriodo} />
        </div>
        <div className="grid gap-6 md:auto-rows-fr md:grid-cols-2">
          <RitmoDeConquistas meses={graficos.ritmo} />
          <DificuldadeCaindo key={periodo} series={graficos.dificuldade} />
          <OndeVoceBrilha areas={graficos.brilho} />
          <UltimosCards registros={registros} autoavaliacaoConcluida={autoavaliacaoConcluida} />
        </div>
      </section>
    </div>
  );
}

export default function InicioLiderado() {
  const { pessoa } = useAuth();
  const consulta = useMinhaEstrela();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Consulta consulta={consulta}>{(dados) => <Conteudo dados={dados} nome={pessoa?.nome.split(" ")[0] ?? ""} />}</Consulta>
    </div>
  );
}
