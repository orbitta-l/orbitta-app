// Aba Time do líder no esquema novo (seção 5 do plano): liderados em ordem
// alfabética, cadastro e remoção.

import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { SenhaTemporariaDialog, type ContaCriada } from "@/shared/ui/SenhaTemporariaDialog";
import { CriarTimeCard } from "../components/CriarTimeCard";
import { NovoLideradoDialog } from "../components/NovoLideradoDialog";
import { useLiderados, useMeuTime, useRemoverLiderado } from "../hooks";
import type { Liderado } from "../api";

const ROTULO_VINCULO = { estagiario: "Estagiário", efetivo: "Efetivo" } as const;

function LinhaLiderado({ liderado, timeId }: { liderado: Liderado; timeId: string }) {
  const { toast } = useToast();
  const remover = useRemoverLiderado(timeId);

  return (
    <Card className="flex flex-wrap items-center gap-4 p-4">
      <div className="min-w-[12rem] flex-1">
        <p className="text-sm font-medium">{liderado.nome}</p>
        <p className="text-xs text-muted-foreground">
          {[liderado.cargo, liderado.vinculo ? ROTULO_VINCULO[liderado.vinculo] : null, liderado.email].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {liderado.primeiro_acesso && <Badge variant="outline">Aguardando primeiro acesso</Badge>}
        <Badge variant="secondary">Aguardando primeira avaliação</Badge>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Remover ${liderado.nome}`}>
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
            <AlertDialogAction
              onClick={() =>
                remover.mutate(liderado.id, {
                  onError: (erro) => toast({ variant: "destructive", title: "Não foi possível remover", description: mensagemDeErro(erro) }),
                })
              }
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function ListaDoTime({ time }: { time: { id: string; nome: string; projeto_externo: string | null } }) {
  const liderados = useLiderados(time.id);
  const [contaCriada, setContaCriada] = useState<ContaCriada | null>(null);

  return (
    <div className="mx-auto max-w-4xl p-6">
      <CabecalhoPagina
        titulo={`Time · ${time.nome}`}
        descricao={time.projeto_externo ? `Quadro do Jira: ${time.projeto_externo}.` : "Sem quadro do Jira ligado ainda."}
        acoes={<NovoLideradoDialog timeId={time.id} aoCriar={setContaCriada} />}
      />
      <Consulta consulta={liderados}>
        {(lista) =>
          lista.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">Cadastre seu primeiro liderado para começar.</Card>
          ) : (
            <ul className="space-y-2">
              {lista.map((liderado) => (
                <li key={liderado.id}>
                  <LinhaLiderado liderado={liderado} timeId={time.id} />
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
