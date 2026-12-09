// Painel do líder (RF22, seções 4, 7 e 8 do plano): saudação, quatro números
// do time, o quadro do Jira e, um abaixo do outro, a matriz de maturidade (o
// mesmo gráfico de antes), as competências do time, os níveis, os
// barreiras de fora do time (barras verticais com filtros), desafios e o lembrete
// de cards concluídos sem registro (só contagem, nunca nota).
// Sem primeira avaliação concluída, os gráficos ficam em cinza e sem animação.

import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  BarChart3,
  Circle,
  Compass,
  Construction,
  ClipboardCheck,
  ClipboardList,
  Layers,
  Mountain,
  Orbit,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { DashboardHeader } from "@/components/DashboardHeader";
import { MetricCard } from "@/components/MetricCard";
import MaturityQuadrantChart from "@/charts/MaturityQuadrantChart";
import { CabecalhoPagina, Carregando, Consulta, ErroCarregamento } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { CriarTimeCard } from "@/features/time/components/CriarTimeCard";
import { useMeuTime } from "@/features/time/hooks";
import { usePainelDoTime, useSincronizarJira } from "../hooks";
import { concluidosSemRegistro, pontosDaMatriz } from "../painel";
import { CompetenciasDoTime, ImpedimentosDoTime, NiveisDoTime, Secao } from "../components/SecoesDoPainel";

type Time = { id: string; nome: string; projeto_externo: string | null };

const icone = "h-5 w-5";

function quando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function QuadroJira({ time, ultima }: { time: Time; ultima: { inicio: string; cards_lidos: number; status: string } | null }) {
  const sincronizar = useSincronizarJira();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();

  const rodar = () =>
    sincronizar.mutate(false, {
      onSuccess: (r) =>
        toast({
          title: "Quadro sincronizado",
          description: `${r.cards_lidos} card${r.cards_lidos === 1 ? "" : "s"} lido${r.cards_lidos === 1 ? "" : "s"}, ${r.concluidos} concluído${r.concluidos === 1 ? "" : "s"}.${r.sem_responsavel ? ` ${r.sem_responsavel} sem responsável ligado ao time.` : ""}${
            r.etapas_comprovadas ? ` ${r.etapas_comprovadas} etapa${r.etapas_comprovadas === 1 ? "" : "s"} de trilha comprovada${r.etapas_comprovadas === 1 ? "" : "s"}${r.barreiras_superadas ? `, ${r.barreiras_superadas} desafio${r.barreiras_superadas === 1 ? "" : "s"} superado${r.barreiras_superadas === 1 ? "" : "s"}` : ""}.` : ""
          }${r.etapas_novas ? ` ${r.etapas_novas} etapa${r.etapas_novas === 1 ? "" : "s"} nova${r.etapas_novas === 1 ? "" : "s"} nas trilhas.` : ""}`,
        }),
      onError: (erro) => avisar("Não foi possível sincronizar o quadro", erro),
    });

  return (
    <section className="mb-8 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-marca-azul p-6 text-white shadow-sm">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10" aria-hidden="true">
          <Orbit className="h-6 w-6" strokeWidth={1.5} />
        </span>
        <div>
        <p className="text-xs uppercase tracking-wider text-marca-nevoa">Sistema {time.nome} · quadro do Jira</p>
        <p className="mt-1 text-lg font-semibold">{time.projeto_externo ?? "Sem projeto ligado"}</p>
        <p className="mt-1 text-sm text-marca-nevoa">
          {ultima
            ? `Última leitura em ${quando(ultima.inicio)}: ${ultima.cards_lidos} cards${ultima.status === "erro" ? " (terminou com erro)" : ""}.`
            : "Ainda não lido. A primeira sincronização lê todos os cards."}
        </p>
        </div>
      </div>
      <Button variant="destaque" className="gap-2" disabled={!time.projeto_externo || sincronizar.isPending} onClick={rodar}>
        <RefreshCw className={cn("h-4 w-4", sincronizar.isPending && "animate-spin motion-reduce:animate-none")} strokeWidth={1.5} aria-hidden="true" />
        {sincronizar.isPending ? "Lendo os cards..." : "Sincronizar agora"}
      </Button>
    </section>
  );
}

function Painel({ time }: { time: Time }) {
  const p = usePainelDoTime(time.id);
  if (p.carregando) return <Carregando texto="Montando o painel do time..." />;
  if (p.erro || !p.dados) return <div className="p-6"><ErroCarregamento erro={p.erro} tentarDeNovo={p.tentarDeNovo} /></div>;

  const { liderados, situacoes, estado, maturidades, dados } = p;
  const ativo = estado === "ativo";
  const nome = (id: string | null) => liderados.find((l) => l.id === id)?.nome ?? "Sem responsável";
  const pendentes = liderados.filter((l) => !situacoes.get(l.id)?.concluida);
  const barreirasAbertas = dados.barreiras.filter((b) => b.status === "aberta");
  const doTime = barreirasAbertas.filter((b) => b.escopo === "time");
  const individuais = barreirasAbertas
    .filter((b) => b.escopo === "individual")
    .sort((a, b) => nome(a.pessoa_id).localeCompare(nome(b.pessoa_id), "pt-BR") || a.tecnologia.localeCompare(b.tecnologia));
  const semRegistro = concluidosSemRegistro(dados.cards, dados.registros);
  const lembretes = liderados
    .filter((l) => (semRegistro.get(l.id) ?? 0) > 0)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const concluidas = new Set(liderados.filter((l) => situacoes.get(l.id)?.concluida).map((l) => l.id));
  const pontos = pontosDaMatriz(liderados, maturidades, concluidas);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-8">
      <DashboardHeader subtitulo={`Sistema ${time.nome} · ${liderados.length} ${liderados.length === 1 ? "liderado" : "liderados"} em órbita`} />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Liderados em órbita" value={liderados.length} icon={<Users className={icone} strokeWidth={1.5} />} />
        <MetricCard title="Primeira avaliação concluída" value={p.concluidas} icon={<ClipboardCheck className={icone} strokeWidth={1.5} />} />
        <MetricCard title="Cards lidos" value={dados.registros.length} icon={<Layers className={icone} strokeWidth={1.5} />} />
        <MetricCard title="Desafios abertos" value={barreirasAbertas.length} icon={<Mountain className={icone} strokeWidth={1.5} />} />
      </div>

      <QuadroJira time={time} ultima={dados.ultimaSincronizacao} />

      {liderados.length === 0 ? (
        <Card className="mb-8 bg-muted/20 p-6 text-center">
          <p className="mb-4 text-muted-foreground">
            Bem-vindo! Para começar, cadastre seu primeiro liderado e faça a primeira avaliação.
          </p>
          <Button asChild className="gap-2">
            <Link to="/lider/time"><UserPlus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />Adicionar liderado</Link>
          </Button>
        </Card>
      ) : pendentes.length > 0 && (
        <Secao titulo="Primeira avaliação" descricao="Autoavaliação do liderado e avaliação comportamental sua. O liderado entra nos gráficos quando as duas terminam." icone={ClipboardCheck}>
          <ul className="divide-y">
            {pendentes.map((l) => {
              const s = situacoes.get(l.id)!;
              return (
                <li key={l.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="flex min-w-[10rem] flex-1 items-center gap-3 font-medium">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary" aria-hidden="true">
                      {l.nome.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                    </span>
                    {l.nome}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    {s.autoavaliacao ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} aria-hidden="true" /> : <Circle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />}
                    Autoavaliação
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    {s.comportamental ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} aria-hidden="true" /> : <Circle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />}
                    Comportamental
                  </span>
                  {!s.comportamental && (
                    <Button asChild size="sm" variant="outline" className="gap-1">
                      <Link to={`/lider/avaliacoes/${l.id}`}>Avaliar <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" /></Link>
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </Secao>
      )}

      <MaturityQuadrantChart empty={!ativo} teamMembers={pontos} rotaDoMembro={(id) => `/lider/time/${id}`} />

      <Secao
        titulo="Competências do time"
        descricao="Quantas pessoas comprovaram cada competência com trabalho e quantas declararam na autoavaliação técnica, dentro e fora do cargo."
        icone={Compass}
      >
        {/* Fica colorido assim que há dados: a autoavaliação já conta, antes da comportamental. */}
        <CompetenciasDoTime itens={dados.competenciasDoTime} totalPessoas={liderados.length} estado={dados.competenciasDoTime.length ? "ativo" : estado} />
      </Secao>

      <Secao titulo="Níveis do time" descricao="Quantas pessoas estão em cada nível, entre as que já têm a primeira avaliação completa." icone={BarChart3}>
        <NiveisDoTime maturidades={[...maturidades.values()]} estado={estado} />
      </Secao>

      <Secao
        titulo="Barreiras por categoria"
        descricao="Obstáculos de fora do time (rede, acesso, ambiente fora do ar, outro time, cliente), lidos dos cards. Quem resolve é a empresa; não indicam necessidade de aprendizagem."
        icone={Construction}
      >
        <ImpedimentosDoTime registros={dados.registros} liderados={liderados} estado={ativo ? "ativo" : estado} />
      </Secao>

      <Secao titulo="Desafios" descricao="Dificuldade 4 ou 5 na mesma tecnologia em 2 cards. Do time: 2 pessoas ou mais. Cada desafio vira etapa na trilha." icone={Mountain}>
        {barreirasAbertas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum desafio aberto. Eles aparecem depois da sincronização do quadro.</p>
        ) : (
          <div className="space-y-4">
            {doTime.map((b) => (
              <div key={b.id} className="rounded-xl bg-primary p-4 text-primary-foreground">
                <p className="text-xs uppercase tracking-wider text-marca-nevoa">Desafio do time</p>
                <p className="mt-1 text-lg font-semibold">{b.tecnologia}</p>
                <p className="text-sm text-marca-nevoa">{b.pessoas_afetadas} pessoas com a mesma dificuldade: uma trilha compartilhada resolve de uma vez.</p>
              </div>
            ))}
            {individuais.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {individuais.map((b) => (
                  <li key={b.id}>
                    <Link to={`/lider/time/${b.pessoa_id}`} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm hover:border-primary">
                      <span className="font-medium">{b.tecnologia}</span>
                      <span className="text-muted-foreground">{nome(b.pessoa_id)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Secao>

      <Secao
        titulo="Cards concluídos sem registro"
        descricao="Só um lembrete: o registro vira evidência quando o liderado fecha o card em Meus cards. Não conta como nota."
        icone={ClipboardList}
      >
        {lembretes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todos os cards concluídos já têm registro.</p>
        ) : (
          <ul className="divide-y text-sm">
            {lembretes.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-4 py-2">
                <span>{l.nome}</span>
                <span className="text-muted-foreground">
                  {semRegistro.get(l.id)} card{semRegistro.get(l.id) === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Secao>
    </div>
  );
}

export default function PainelLider() {
  const time = useMeuTime();
  return (
    <Consulta consulta={time}>
      {(meuTime) =>
        meuTime ? (
          <Painel time={meuTime} />
        ) : (
          <div className="p-6">
            <CabecalhoPagina titulo="Bem-vindo ao ORBITTA" descricao="Comece criando o seu time." />
            <CriarTimeCard />
          </div>
        )
      }
    </Consulta>
  );
}
