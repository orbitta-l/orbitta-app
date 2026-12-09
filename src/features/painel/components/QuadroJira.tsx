// Faixa do quadro do Jira com "Sincronizar agora" (RF03): fica na tela Time,
// onde estão as tarefas que vêm do quadro.

import { Orbit, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { useSincronizarJira } from "../hooks";

type Time = { id: string; nome: string; projeto_externo: string | null };

function quando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function QuadroJira({ time, ultima }: { time: Time; ultima: { inicio: string; cards_lidos: number; status: string } | null }) {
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

