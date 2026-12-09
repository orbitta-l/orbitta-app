// Time do líder (ADR 0015): liderados em ordem alfabética, cada um num cartão
// com cargo, selo do ciclo de avaliação e tarefas ativas (cards em andamento
// e o lembrete de concluídos sem registro). Cadastro, remoção, leitura do
// quadro do Jira e comparação de perfis (RF23).

import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { SenhaTemporariaDialog, type ContaCriada } from "@/shared/ui/SenhaTemporariaDialog";
import { CriarTimeCard } from "../components/CriarTimeCard";
import { NovoLideradoDialog } from "../components/NovoLideradoDialog";
import { ComparacaoDePerfis } from "../components/ComparacaoDePerfis";
import { useLiderados, useMeuTime, useQuadroDoTime, useRemoverLiderado } from "../hooks";
import type { CicloAtual, Liderado } from "../api";
import { AvatarDaPessoa } from "@/shared/ui/AvatarDaPessoa";
import { useFotosPorPessoa } from "@/features/perfil/hooks";
import { QuadroJira } from "@/features/painel/components/QuadroJira";
import { cn } from "@/lib/utils";
import { type SeloDoCiclo, seloDoCiclo, type TarefaAtiva, tarefasAtivas } from "../time";

const ROTULO_VINCULO = { estagiario: "Estagiário", efetivo: "Efetivo" } as const;

const ESTILO_SELO: Record<SeloDoCiclo, string> = {
  "Em dia": "border text-muted-foreground",
  Pendente: "bg-marca-cobre text-marca-preto",
  Atrasada: "bg-marca-noite text-white",
};

function CartaoLiderado({
  liderado,
  timeId,
  ciclo,
  tarefas,
  foto,
}: {
  liderado: Liderado;
  foto: string | null;
  timeId: string;
  ciclo: CicloAtual | null;
  tarefas: { emAndamento: TarefaAtiva[]; concluidosSemRegistro: number };
}) {
  const avisar = useAvisoDeErro();
  const remover = useRemoverLiderado(timeId);
  const selo = seloDoCiclo(ciclo, new Date());

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start gap-3">
        <AvatarDaPessoa
          nome={liderado.nome}
          foto={foto}
          className="h-12 w-12 rounded-xl border border-marca-nevoa/30 bg-marca-cobre"
          classeDasIniciais="text-sm text-marca-preto"
        />
        <div className="min-w-0 flex-1">
          <Link to={`/lider/time/${liderado.id}`} className="block truncate font-medium hover:underline">
            {liderado.nome}
          </Link>
          <p className="truncate text-xs text-muted-foreground">
            {[liderado.cargo, liderado.vinculo ? ROTULO_VINCULO[liderado.vinculo] : null].filter(Boolean).join(" · ") || "Sem cargo"}
          </p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", ESTILO_SELO[selo])} title={ciclo ? `Ciclo ${ciclo.ciclo}` : undefined}>
          {selo}
        </span>
      </div>

      {liderado.primeiro_acesso && <Badge variant="outline" className="mt-3 self-start">Aguardando primeiro acesso</Badge>}

      <div className="mt-4 flex-1">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Tarefas ativas</p>
        {tarefas.emAndamento.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">Nenhum card em andamento.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {tarefas.emAndamento.slice(0, 3).map((t) => (
              <li key={t.id} className="text-sm">
                <a href={t.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  {t.chave}
                  <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                </a>
                <span className="text-muted-foreground"> · {t.titulo}</span>
                {t.tecnologias.length > 0 && <span className="block text-xs text-muted-foreground">{t.tecnologias.join(", ")}</span>}
              </li>
            ))}
            {tarefas.emAndamento.length > 3 && <li className="text-xs text-muted-foreground">e mais {tarefas.emAndamento.length - 3}</li>}
          </ul>
        )}
        {tarefas.concluidosSemRegistro > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            {tarefas.concluidosSemRegistro} {tarefas.concluidosSemRegistro === 1 ? "card concluído" : "cards concluídos"} sem registro (lembrete, não nota)
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Button asChild size="sm" variant="outline"><Link to={`/lider/time/${liderado.id}`}>Ver ficha</Link></Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" className="ml-auto" aria-label={`Remover ${liderado.nome}`}>
              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover {liderado.nome}?</AlertDialogTitle>
              <AlertDialogDescription>
                A conta e os dados individuais são apagados. Use quando a pessoa sair do time ou da empresa.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <AlertDialogAction onClick={() => remover.mutate(liderado.id, { onError: (erro) => avisar("Não foi possível remover", erro) })}>
                Remover
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Card>
  );
}

function ListaDoTime({ time }: { time: { id: string; nome: string; projeto_externo: string | null } }) {
  const liderados = useLiderados(time.id);
  const fotoDe = useFotosPorPessoa(liderados.data ?? []);
  const quadro = useQuadroDoTime(time.id);
  const [contaCriada, setContaCriada] = useState<ContaCriada | null>(null);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
      <CabecalhoPagina
        titulo={`Time · ${time.nome}`}
        descricao="Liderados em ordem alfabética, com o ciclo de avaliação e as tarefas ativas de cada um."
        acoes={
          <div className="flex flex-wrap gap-2">
            <ComparacaoDePerfis liderados={(liderados.data ?? []).map((l) => ({ id: l.id, nome: l.nome }))} />
            <NovoLideradoDialog timeId={time.id} aoCriar={setContaCriada} />
          </div>
        }
      />
      <QuadroJira time={time} ultima={quadro.data?.ultimaSincronizacao ?? null} />
      <Consulta consulta={liderados}>
        {(lista) =>
          lista.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">Cadastre seu primeiro liderado para começar.</Card>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {lista.map((liderado) => (
                <li key={liderado.id}>
                  <CartaoLiderado
                    liderado={liderado}
                    timeId={time.id}
                    ciclo={quadro.data?.ciclos.get(liderado.id) ?? null}
                    tarefas={tarefasAtivas(liderado.id, quadro.data?.cards ?? [], quadro.data?.registros ?? [])}
                    foto={fotoDe(liderado.id)}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </Consulta>
      <SenhaTemporariaDialog conta={contaCriada} aoFechar={() => setContaCriada(null)} />
    </div>
  );
}

export default function TimeLider() {
  const time = useMeuTime();
  return (
    <Consulta consulta={time}>
      {(meuTime) => (meuTime ? <ListaDoTime time={meuTime} /> : <div className="p-6"><CriarTimeCard /></div>)}
    </Consulta>
  );
}
