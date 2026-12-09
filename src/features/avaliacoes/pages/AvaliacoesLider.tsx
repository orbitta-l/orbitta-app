// Avaliações trimestrais do líder (/lider/avaliacoes; ADR 0015, RF07, RF10).
// Pendentes (autoavaliação feita, falta a avaliação do líder), aguardando a
// autoavaliação, próximas (com a data, que o líder pode mudar ou abrir na
// hora) e concluídas. Pessoas em ordem alfabética em cada seção.

import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, ClipboardCheck, Hourglass, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { CabecalhoPagina, Carregando, ErroCarregamento } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { CriarTimeCard } from "@/features/time/components/CriarTimeCard";
import { useLiderados, useMeuTime } from "@/features/time/hooks";
import { seloDoCiclo } from "@/features/time/time";
import { type CicloComNome, secoesDosCiclos } from "../ciclos";
import { useAbrirCicloAgora, useCiclosDoTime, useMudarDataDoCiclo } from "../hooks";

function data(iso: string | null) {
  if (!iso) return "-";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

const nomeDoCiclo = (c: string) => (c === "inicial" ? "inicial" : c);

function Secao({ titulo, descricao, icone: Icone, vazio, children, quantos }: {
  titulo: string;
  descricao: string;
  icone: typeof ClipboardCheck;
  vazio: string;
  quantos: number;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={titulo} className="rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-subtitulo text-xl">
        <Icone className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
        {titulo}
        <span className="text-sm text-muted-foreground">({quantos})</span>
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>
      {quantos === 0 ? <p className="mt-4 text-sm text-muted-foreground">{vazio}</p> : <ul className="mt-4 divide-y">{children}</ul>}
    </section>
  );
}

function Proxima({ ciclo }: { ciclo: CicloComNome }) {
  const [novaData, setNovaData] = useState(ciclo.abre_em);
  const mudar = useMudarDataDoCiclo();
  const abrir = useAbrirCicloAgora();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();
  const hoje = new Date().toISOString().slice(0, 10);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="font-medium">{ciclo.nome}</p>
        <p className="text-xs text-muted-foreground">Ciclo {nomeDoCiclo(ciclo.ciclo)} abre em {data(ciclo.abre_em)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`data-${ciclo.pessoa_id}`}>Data da próxima avaliação de {ciclo.nome}</label>
        <Input id={`data-${ciclo.pessoa_id}`} type="date" min={hoje} value={novaData} onChange={(e) => setNovaData(e.target.value)} className="h-9 w-40" />
        <Button
          size="sm"
          variant="outline"
          disabled={!novaData || novaData === ciclo.abre_em || mudar.isPending}
          onClick={() =>
            mudar.mutate(
              { pessoaId: ciclo.pessoa_id, data: novaData },
              { onSuccess: () => toast({ title: "Data atualizada", description: `${ciclo.nome}: avaliação em ${data(novaData)}.` }), onError: (e) => avisar("Não foi possível mudar a data", e) },
            )
          }
        >
          Mudar data
        </Button>
        <Button
          size="sm"
          className="gap-2"
          disabled={abrir.isPending}
          onClick={() =>
            abrir.mutate(ciclo.pessoa_id, {
              onSuccess: () => toast({ title: "Ciclo aberto", description: `${ciclo.nome} recebeu o aviso para fazer a autoavaliação.` }),
              onError: (e) => avisar("Não foi possível abrir o ciclo", e),
            })
          }
        >
          <PlayCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Abrir agora
        </Button>
      </div>
    </li>
  );
}

function Conteudo({ timeId }: { timeId: string }) {
  const liderados = useLiderados(timeId);
  const ciclos = useCiclosDoTime(timeId);
  if (liderados.isLoading || ciclos.isLoading) return <Carregando />;
  if (ciclos.error || liderados.error) return <ErroCarregamento erro={ciclos.error ?? liderados.error} tentarDeNovo={() => void ciclos.refetch()} />;

  const nomes = new Map((liderados.data ?? []).map((l) => [l.id, l.nome]));
  const s = secoesDosCiclos(ciclos.data ?? [], nomes);
  const hoje = new Date();

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Secao titulo="Pendentes" descricao="A autoavaliação está pronta: falta a sua avaliação comportamental." icone={ClipboardCheck} vazio="Nenhuma avaliação esperando por você." quantos={s.pendentes.length}>
        {s.pendentes.map((c) => (
          <li key={c.pessoa_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{c.nome}</p>
              <p className="text-xs text-muted-foreground">Ciclo {nomeDoCiclo(c.ciclo)} · prazo {data(c.prazo_em)}</p>
            </div>
            <div className="flex items-center gap-2">
              {seloDoCiclo(c, hoje) === "Atrasada" && <span className="rounded-full bg-marca-noite px-2.5 py-0.5 text-xs text-white">Atrasada</span>}
              <Button asChild size="sm" variant="destaque"><Link to={`/lider/avaliacoes/${c.pessoa_id}`}>Avaliar</Link></Button>
            </div>
          </li>
        ))}
      </Secao>

      <Secao titulo="Aguardando a autoavaliação" descricao="O ciclo está aberto; o liderado recebeu o aviso e um lembrete depois de 5 dias." icone={Hourglass} vazio="Ninguém com autoavaliação pendente." quantos={s.aguardando.length}>
        {s.aguardando.map((c) => {
          const atrasada = seloDoCiclo(c, hoje) === "Atrasada";
          return (
            <li key={c.pessoa_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
              <div>
                <p className="font-medium">{c.nome}</p>
                <p className="text-xs text-muted-foreground">Ciclo {nomeDoCiclo(c.ciclo)} · aberto em {data(c.abre_em)} · prazo {data(c.prazo_em)}</p>
              </div>
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs", atrasada ? "bg-marca-noite text-white" : "border text-muted-foreground")}>{atrasada ? "Atrasada" : "No prazo"}</span>
            </li>
          );
        })}
      </Secao>

      <Secao titulo="Próximas avaliações" descricao="A cada trimestre. Mude a data ou abra na hora; o liderado é avisado." icone={CalendarClock} vazio="Nenhuma avaliação agendada." quantos={s.proximas.length}>
        {s.proximas.map((c) => <Proxima key={c.pessoa_id} ciclo={c} />)}
      </Secao>

      <Secao titulo="Concluídas" descricao="Último ciclo concluído de cada liderado." icone={ClipboardCheck} vazio="Nenhum ciclo concluído ainda." quantos={s.concluidas.length}>
        {s.concluidas.map((c) => (
          <li key={c.pessoa_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
            <div>
              <p className="font-medium">{c.nome}</p>
              <p className="text-xs text-muted-foreground">Ciclo {nomeDoCiclo(c.ciclo)} concluído em {data(c.concluido_em)}</p>
            </div>
            <span className="text-xs text-muted-foreground">Próxima: {data(c.proxima_em)}</span>
          </li>
        ))}
      </Secao>
    </div>
  );
}

export default function AvaliacoesLider() {
  const time = useMeuTime();
  if (time.isLoading) return <Carregando />;
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
      <CabecalhoPagina
        titulo="Avaliações"
        descricao="A cada trimestre: o liderado faz a autoavaliação técnica e você avalia o comportamento. A parte técnica vem das evidências."
      />
      {time.data ? <Conteudo timeId={time.data.id} /> : <CriarTimeCard />}
    </div>
  );
}
