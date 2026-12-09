// Aba Time do líder no esquema novo (seção 5 do plano): liderados em ordem
// alfabética, cadastro e remoção.

import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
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
import { useLiderados, useMeuTime, useRemoverLiderado } from "../hooks";
import type { Liderado } from "../api";
import { usePainelDoTime } from "@/features/painel/hooks";
import type { SituacaoPrimeiraAvaliacao } from "@/features/painel/painel";

const ROTULO_VINCULO = { estagiario: "Estagiário", efetivo: "Efetivo" } as const;

function Marca({ feito, texto }: { feito: boolean; texto: string }) {
  const Icone = feito ? CheckCircle2 : Circle;
  return (
    <span className="flex items-center gap-1 text-xs text-muted-foreground">
      <Icone className={feito ? "h-3.5 w-3.5 text-primary" : "h-3.5 w-3.5"} strokeWidth={1.5} aria-hidden="true" />
      {texto}
    </span>
  );
}

function LinhaLiderado({ liderado, timeId, situacao }: { liderado: Liderado; timeId: string; situacao?: SituacaoPrimeiraAvaliacao }) {
  const avisar = useAvisoDeErro();
  const remover = useRemoverLiderado(timeId);

  return (
    <Card className="flex flex-wrap items-center gap-4 p-4">
      <div className="min-w-[12rem] flex-1">
        <p className="text-sm font-medium">{liderado.nome}</p>
        <p className="text-xs text-muted-foreground">
          {[liderado.cargo, liderado.vinculo ? ROTULO_VINCULO[liderado.vinculo] : null, liderado.email].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {liderado.primeiro_acesso && <Badge variant="outline">Aguardando primeiro acesso</Badge>}
        {situacao?.concluida ? (
          <Badge>Avaliado</Badge>
        ) : (
          <>
            <Marca feito={!!situacao?.autoavaliacao} texto="Autoavaliação" />
            <Marca feito={!!situacao?.comportamental} texto="Comportamental" />
          </>
        )}
      </div>
      <div className="flex gap-2">
        {!situacao?.comportamental && (
          <Button asChild size="sm" variant="outline"><Link to={`/lider/avaliacoes/${liderado.id}`}>Avaliar</Link></Button>
        )}
        <Button asChild size="sm" variant="ghost"><Link to={`/lider/time/${liderado.id}`}>Ver ficha</Link></Button>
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
                  onError: (erro) => avisar("Não foi possível remover", erro),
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
  const { situacoes } = usePainelDoTime(time.id);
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
                  <LinhaLiderado liderado={liderado} timeId={time.id} situacao={situacoes.get(liderado.id)} />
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
