// Ficha do liderado para o líder (RF12, RF22). Organizada do geral para o
// detalhe: cabeçalho com nível e prontidão; quatro números; o que pede atenção
// agora; e abas para as competências (radar com filtros e evidências de cada
// uma), os cards e desafios, e a trilha. Barreira é obstáculo de fora do time;
// desafio é dificuldade que se repete e vira etapa na trilha (ADR 0011).

import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ClipboardCheck, Construction, ExternalLink, Layers, Mountain, Sparkles, Telescope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Consulta } from "@/shared/ui/Pagina";
import { AvatarDaPessoa } from "@/shared/ui/AvatarDaPessoa";
import { useFotos } from "@/features/perfil/hooks";
import { useFichaLiderado } from "../hooks";
import { TarefasDoLiderado } from "@/features/time/components/TarefasDoLiderado";
import { TrilhaDoLiderado } from "@/features/trilha/components/TrilhaDoLiderado";
import { ROTULO_IMPEDIMENTO, ROTULO_NIVEL, posicaoDoNivel, type NivelGeral } from "../painel";
import type { FichaLiderado as Ficha } from "../api";
import { CompetenciasDaFicha } from "../components/CompetenciasDaFicha";

/** Régua de 4 casas: em formação, M1 a M4. */
function Regua({ rotulo, nivel, ajuda }: { rotulo: string; nivel: NivelGeral; ajuda: string }) {
  const posicao = posicaoDoNivel(nivel);
  return (
    <div className="rounded-2xl bg-tema-texto/10 p-4">
      <p className="text-xs uppercase tracking-wider text-tema-suave">{rotulo}</p>
      <p className="mt-1 font-titulo text-xl">{ROTULO_NIVEL[nivel]}</p>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= posicao ? "bg-tema-brilho" : "bg-tema-texto/20")} />
        ))}
      </div>
      <p className="mt-2 text-xs text-tema-suave">{ajuda}</p>
    </div>
  );
}

function Prontidao({ pct }: { pct: number }) {
  const r = 34;
  const volta = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={r} fill="none" className="stroke-tema-texto/20" strokeWidth="6" />
        <circle cx="40" cy="40" r={r} fill="none" className="stroke-tema-brilho" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(pct / 100) * volta} ${volta}`} />
      </svg>
      <div>
        <p className="font-titulo text-2xl">{pct}%</p>
        <p className="max-w-[10rem] text-xs text-tema-suave">das competências observadas já estão no próximo nível</p>
      </div>
    </div>
  );
}

function Numero({ icone: Icone, valor, rotulo }: { icone: typeof Layers; valor: number; rotulo: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-tema to-tema-2 text-tema-texto" aria-hidden="true">
        <Icone className="h-5 w-5" strokeWidth={1.5} />
      </span>
      <div>
        <p className="font-titulo text-xl leading-tight text-foreground">{valor}</p>
        <p className="text-xs text-muted-foreground">{rotulo}</p>
      </div>
    </div>
  );
}

function Conteudo({ ficha, pessoaId }: { ficha: Ficha; pessoaId: string }) {
  const { pessoa, maturidade, competencias, evidencias, registros, barreiras } = ficha;
  const [aba, setAba] = useState("competencias");
  const primeiroNome = pessoa.nome.split(" ")[0];
  const fotos = useFotos([pessoa.foto_path]);
  const foto = (pessoa.foto_path && fotos.data?.[pessoa.foto_path]) || null;
  const comprovadas = competencias.filter((c) => c.comprovado).length;
  const declaradas = competencias.filter((c) => c.declarado).length;
  const abertas = barreiras.filter((b) => b.status === "aberta");
  const comBarreira = registros.filter((r) => r.impedimento && r.impedimento !== "nenhum");
  const semSituacao = competencias.filter((c) => c.doCargo && c.situacao === "nao_observada");
  const semCompetencia = evidencias.filter((e) => !e.competencia_id && e.tecnologia);

  const atencao = [
    !maturidade && {
      icone: ClipboardCheck,
      texto: `A primeira avaliação de ${primeiroNome} ainda não está completa: faltam a autoavaliação técnica ou a sua avaliação comportamental.`,
      acao: <Button asChild size="sm" variant="destaque"><Link to={`/lider/avaliacoes/${pessoa.id}`}>Avaliar</Link></Button>,
    },
    abertas.length > 0 && {
      icone: Mountain,
      texto: `${abertas.length === 1 ? "Desafio aberto" : `${abertas.length} desafios abertos`} em ${abertas.map((b) => b.tecnologia).join(", ")}. A trilha propõe etapas para superar.`,
      acao: <Button size="sm" variant="outline" onClick={() => setAba("trilha")}>Ver trilha</Button>,
    },
    comBarreira.length > 0 && {
      icone: Construction,
      texto: `${comBarreira.length} ${comBarreira.length === 1 ? "card travado" : "cards travados"} por barreira de fora do time (${[...new Set(comBarreira.map((r) => ROTULO_IMPEDIMENTO[r.impedimento!] ?? r.impedimento_outro ?? "outro"))].join(", ").toLowerCase()}). Quem resolve é a empresa, não ${primeiroNome}.`,
      acao: <Button size="sm" variant="outline" onClick={() => setAba("cards")}>Ver cards</Button>,
    },
    semSituacao.length > 0 && {
      icone: Telescope,
      texto: `${semSituacao.length} ${semSituacao.length === 1 ? "competência do cargo ainda sem situação" : "competências do cargo ainda sem situação"} no trabalho. Não pesa contra; vale planejar uma oportunidade.`,
      acao: null,
    },
  ].filter(Boolean) as { icone: typeof Layers; texto: string; acao: React.ReactNode }[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Link to="/lider/time" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        Time
      </Link>

      <header className="sobre-tema rounded-3xl bg-gradient-to-br from-tema to-tema-2 p-6 text-tema-texto shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <AvatarDaPessoa
              nome={pessoa.nome}
              foto={foto}
              className="h-16 w-16 rounded-2xl border border-marca-nevoa/30 bg-marca-cobre"
              classeDasIniciais="text-lg text-marca-preto"
            />
            <div>
            <p className="font-subtitulo text-base text-tema-suave">
              {[pessoa.cargo, pessoa.vinculo === "estagiario" ? "Estagiário" : "Efetivo"].filter(Boolean).join(" · ")}
            </p>
            <h1 className="mt-1 font-titulo text-2xl">{pessoa.nome}</h1>
            <p className="mt-2 max-w-md text-sm text-tema-suave">Só você e o RH veem estes números. A dificuldade dos cards nunca reduz o nível, e o que é declarado nunca o sobe.</p>
            </div>
          </div>
          {maturidade && <Prontidao pct={maturidade.prontidao_pct} />}
        </div>
        {maturidade && (
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <Regua rotulo="Nível geral" nivel={maturidade.nivel} ajuda="Junta o técnico e o comportamental, pelo peso de cada competência." />
            <Regua rotulo="Técnico" nivel={maturidade.nivel_tecnico} ajuda="Sobe com cards e etapas comprovadas." />
            <Regua rotulo="Comportamental" nivel={maturidade.nivel_comportamental} ajuda="Vem da sua avaliação." />
          </div>
        )}
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Numero icone={Sparkles} valor={comprovadas} rotulo="Competências comprovadas" />
        <Numero icone={Telescope} valor={declaradas} rotulo="Declaradas na autoavaliação" />
        <Numero icone={Layers} valor={registros.length} rotulo="Cards lidos do quadro" />
        <Numero icone={Mountain} valor={abertas.length} rotulo="Desafios abertos" />
      </div>

      {atencao.length > 0 && (
        <section className="mt-6 rounded-3xl border-l-4 border-marca-cobre bg-card p-5 shadow-sm sm:p-6" aria-labelledby="titulo-atencao">
          <h2 id="titulo-atencao" className="font-subtitulo text-lg text-foreground">O que pede atenção agora</h2>
          <ul className="mt-3 divide-y">
            {atencao.map((a) => (
              <li key={a.texto} className="flex flex-wrap items-center gap-3 py-3">
                <a.icone className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
                <p className="min-w-[14rem] flex-1 text-sm text-foreground">{a.texto}</p>
                {a.acao}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Tabs value={aba} onValueChange={setAba} className="mt-8">
        <TabsList className="h-auto flex-wrap gap-1 rounded-2xl bg-card p-1 shadow-sm">
          <TabsTrigger value="competencias" className="rounded-xl px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Competências
          </TabsTrigger>
          <TabsTrigger value="cards" className="rounded-xl px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Cards e desafios ({registros.length})
          </TabsTrigger>
          <TabsTrigger value="trilha" className="rounded-xl px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Trilha
          </TabsTrigger>
          <TabsTrigger value="tarefas" className="rounded-xl px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Tarefas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="competencias" className="mt-4">
          <section className="rounded-3xl bg-card p-5 shadow-sm sm:p-6">
            <h2 className="font-subtitulo text-xl text-foreground">Competências de {primeiroNome}</h2>
            <p className="mb-5 text-sm text-muted-foreground">
              O azul é o que o trabalho e a sua avaliação comprovaram; o tracejado é o que {primeiroNome} declarou na autoavaliação técnica.
            </p>
            {competencias.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ainda sem competências: aparecem com a autoavaliação, a sua avaliação e os cards sincronizados.</p>
            ) : (
              <CompetenciasDaFicha competencias={competencias} evidencias={evidencias} />
            )}
          </section>
        </TabsContent>

        <TabsContent value="cards" className="mt-4 space-y-6">
          {abertas.length > 0 && (
            <section className="rounded-3xl bg-card p-5 shadow-sm sm:p-6">
              <h2 className="font-subtitulo text-lg text-foreground">Desafios abertos</h2>
              <p className="text-sm text-muted-foreground">Dificuldade 4 ou 5 na mesma tecnologia em 2 cards. Não reduz o nível; vira etapa na trilha.</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {abertas.map((b) => (
                  <li key={b.id} className="rounded-full bg-marca-cobre px-3 py-1 text-sm text-marca-preto">{b.tecnologia}</li>
                ))}
              </ul>
            </section>
          )}
          <section className="rounded-3xl bg-card p-5 shadow-sm sm:p-6">
            <h2 className="font-subtitulo text-lg text-foreground">Cards lidos do quadro</h2>
            {registros.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Nenhum card lido ainda. Use "Sincronizar agora" no painel.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Card</th>
                      <th className="py-2 pr-4 font-medium">Tecnologias</th>
                      <th className="py-2 pr-4 font-medium">Dificuldade</th>
                      <th className="py-2 pr-4 font-medium">Tema</th>
                      <th className="py-2 font-medium">Barreira</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {registros.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-4">
                          {r.card && (
                            <a href={r.card.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                              {r.card.chave} <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                            </a>
                          )}
                          {r.card?.titulo && <p className="text-xs text-muted-foreground">{r.card.titulo}</p>}
                        </td>
                        <td className="py-2 pr-4">{r.tecnologias.join(", ") || "-"}</td>
                        <td className="py-2 pr-4">{r.dificuldade ?? "-"}</td>
                        <td className="py-2 pr-4 text-muted-foreground">{r.tema_dificuldade ?? "-"}</td>
                        <td className="py-2 text-muted-foreground">
                          {r.impedimento && r.impedimento !== "nenhum" ? ROTULO_IMPEDIMENTO[r.impedimento] ?? r.impedimento : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {semCompetencia.length > 0 && (
              <p className="mt-4 text-xs text-muted-foreground">
                Tecnologias sem competência ligada (contam para a trilha, não para o nível): {[...new Set(semCompetencia.map((e) => e.tecnologia))].join(", ")}.
              </p>
            )}
          </section>
        </TabsContent>

        <TabsContent value="trilha" className="mt-4">
          <TrilhaDoLiderado pessoaId={pessoaId} />
          <p className="mt-4 flex items-center gap-1 text-xs text-muted-foreground">
            Cada etapa comprovada vira evidência forte e aparece na aba Competências.
            <button type="button" className="inline-flex items-center gap-1 text-primary hover:underline" onClick={() => setAba("competencias")}>
              Ver competências <ArrowRight className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </p>
        </TabsContent>

        <TabsContent value="tarefas" className="mt-4">
          <TarefasDoLiderado pessoaId={pessoaId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function FichaLiderado() {
  const { pessoaId } = useParams();
  const consulta = useFichaLiderado(pessoaId);
  return <Consulta consulta={consulta}>{(ficha) => <Conteudo ficha={ficha} pessoaId={pessoaId!} />}</Consulta>;
}
