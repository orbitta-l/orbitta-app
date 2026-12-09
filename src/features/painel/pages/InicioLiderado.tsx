// Tela inicial do liderado: a estrela em formação. O brilho vem só de
// conquistas (competências e tecnologias com evidência de card ou do líder);
// nada de maturidade ou prontidão aqui (regra 11). Mostra a autoavaliação
// pendente, os cards lidos do quadro e os blocos para ajustar.

import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, ExternalLink, Rocket, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { Consulta } from "@/shared/ui/Pagina";
import { CeuEstatico } from "@/shared/ui/CeuEstatico";
import { useMinhaEstrela } from "../hooks";

// Pontos fixos em volta do centro; acendem na ordem, nunca apagam.
const PONTOS = [
  [50, 14], [78, 26], [88, 52], [76, 78], [50, 88], [24, 78], [12, 52], [22, 26],
  [64, 8], [92, 36], [92, 68], [36, 92], [8, 68], [8, 36], [36, 8], [64, 92],
];

function Estrela({ acesas }: { acesas: number }) {
  const n = Math.min(acesas, PONTOS.length);
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" role="img" aria-label={n ? "Sua estrela, com pontos de luz acesos pelas suas conquistas" : "Sua estrela em formação"}>
      <circle cx="50" cy="50" r="30" fill="none" stroke="#CFD0CE" strokeOpacity="0.2" strokeWidth="0.4" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="#CFD0CE" strokeOpacity="0.12" strokeWidth="0.4" />
      {PONTOS.map(([x, y], i) => (
        <g key={i}>
          {i < n && <line x1="50" y1="50" x2={x} y2={y} stroke="#E09F7D" strokeOpacity="0.25" strokeWidth="0.3" />}
          <circle cx={x} cy={y} r={i < n ? 1.8 : 0.9} fill={i < n ? "#E09F7D" : "#CFD0CE"} fillOpacity={i < n ? 1 : 0.35} />
        </g>
      ))}
      <circle cx="50" cy="50" r={6 + Math.min(n, 12) * 0.35} fill="#E09F7D" fillOpacity="0.18" />
      <circle cx="50" cy="50" r="4.5" fill="#E09F7D" />
    </svg>
  );
}

export default function InicioLiderado() {
  const { pessoa } = useAuth();
  const consulta = useMinhaEstrela();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Consulta consulta={consulta}>
        {({ autoavaliacaoConcluida, evidencias, registros, barreiras }) => {
          const conquistas = [
            ...new Set(evidencias.map((e) => e.competencias?.nome ?? e.tecnologia).filter((x): x is string => !!x)),
          ].sort((a, b) => a.localeCompare(b, "pt-BR"));
          const paraAjustar = registros.filter((r) => !r.bloco_valido && r.card);
          const rotas = barreiras.filter((b) => b.status === "aberta");

          return (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-tema to-tema-2 p-6 text-white shadow-sm sm:p-8">
                <CeuEstatico className="pointer-events-none absolute inset-0 h-full w-full" />
                <div className="relative">
                  <p className="font-subtitulo text-base text-marca-nevoa">Olá, {pessoa?.nome.split(" ")[0]}</p>
                  <h1 className="mt-2 font-titulo text-xl leading-snug sm:text-2xl">Sua estrela em formação</h1>
                  <div className="mx-auto my-6 aspect-square w-full max-w-[18rem]">
                    <Estrela acesas={conquistas.length} />
                  </div>
                  {conquistas.length ? (
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-xs uppercase tracking-wider text-marca-nevoa">Acenderam a sua estrela</p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {conquistas.map((c) => (
                          <li key={c} className="rounded-full border border-white/20 px-3 py-1 text-sm">{c}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-center text-sm text-marca-nevoa">As primeiras conquistas acendem aqui.</p>
                  )}
                </div>
              </section>

              <div className="space-y-6">
                {!autoavaliacaoConcluida && (
                  <section className="rounded-3xl border-2 border-marca-cobre bg-card p-6 sm:p-8">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">Primeira missão</p>
                    <h2 className="mt-2 text-xl font-semibold">Marque o seu ponto de partida</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Uma autoavaliação técnica: em cada competência do seu cargo, escolha a frase que parece com o que você faz hoje. Depois, se quiser, declare outras áreas que conhece e marque o que quer aprender.
                    </p>
                    <Button asChild size="lg" variant="destaque" className="mt-5 gap-2">
                      <Link to="/liderado/autoavaliacao">
                        <Rocket className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        Começar a autoavaliação
                      </Link>
                    </Button>
                  </section>
                )}

                {paraAjustar.length > 0 && (
                  <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6">
                    <h2 className="flex items-center gap-2 font-medium text-primary">
                      <AlertCircle className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                      Blocos para ajustar
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">O ORBITTA não conseguiu ler tudo nestes cards. Ajuste no Jira e o líder sincroniza de novo.</p>
                    <ul className="mt-4 space-y-2">
                      {paraAjustar.map((r) => (
                        <li key={r.id} className="rounded-xl bg-card p-3 text-sm">
                          <a href={r.card!.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                            {r.card!.chave}
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                          </a>
                          <span className="text-muted-foreground"> · {r.avisos.join(" ")}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {rotas.length > 0 && (
                  <section className="rounded-3xl border bg-card p-6">
                    <h2 className="flex items-center gap-2 font-medium">
                      <Route className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
                      Próximas rotas da sua trilha
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">Temas em que os seus cards pediram mais esforço. A trilha propõe etapas para eles.</p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {rotas.map((b) => (
                        <li key={b.id} className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">{b.tecnologia}</li>
                      ))}
                    </ul>
                    <Button asChild variant="outline" size="sm" className="mt-4 gap-2">
                      <Link to="/liderado/trilha">
                        Ver a minha trilha
                        <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </Link>
                    </Button>
                  </section>
                )}

                <section className="rounded-3xl border bg-card p-6">
                  <h2 className="font-medium">Seus cards lidos do quadro</h2>
                  {registros.length === 0 ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Escreva o bloco ORBITTA na descrição dos seus cards. Quando o líder sincronizar o quadro, eles aparecem aqui.
                    </p>
                  ) : (
                    <ol className="mt-4 space-y-3 border-l border-border pl-5">
                      {registros.map((r) => (
                        <li key={r.id} className="relative">
                          <span
                            className={cn("absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full", r.bloco_valido ? "bg-marca-cobre" : "border border-muted-foreground bg-background")}
                            aria-hidden="true"
                          />
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            {r.card && (
                              <a href={r.card.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                                {r.card.chave}
                                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                              </a>
                            )}
                            {r.tecnologias.map((t) => (
                              <span key={t} className="rounded-md bg-secondary px-2 py-0.5 text-xs">{t}</span>
                            ))}
                          </div>
                          {r.tema_dificuldade && <p className="mt-1 text-xs text-muted-foreground">Tema: {r.tema_dificuldade}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                  {autoavaliacaoConcluida && (
                    <p className="mt-6 flex items-center gap-1 text-xs text-muted-foreground">
                      Autoavaliação técnica enviada.
                      <Link to="/liderado/autoavaliacao" className="inline-flex items-center gap-1 text-primary hover:underline">
                        Atualizar <ArrowRight className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                      </Link>
                    </p>
                  )}
                </section>
              </div>
            </div>
          );
        }}
      </Consulta>
    </div>
  );
}
