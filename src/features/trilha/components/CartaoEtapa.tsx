// Uma etapa da trilha: de onde veio, o objetivo, os 4 passos (entender,
// praticar, aplicar, comprovar), o conteúdo do catálogo e as ações do liderado.
// O último passo não se marca à mão: um card com a mesma tecnologia e
// dificuldade até 3 comprova a etapa na próxima sincronização.

import { forwardRef, useEffect, useState } from "react";
import { BookOpen, Check, Crosshair, ExternalLink, MessageSquareText, Pause, Play, Telescope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { PASSOS, ROTULO_ORIGEM, type AcaoEtapa, type EtapaDaTrilha, type Passo } from "../api";
import { MateriaisDoPasso } from "./MateriaisDoPasso";

const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

/** Os 4 passos; cada um é um botão que mostra o texto e os materiais dele. */
function Passos({ etapa, visto, aoVer }: { etapa: EtapaDaTrilha; visto: Passo; aoVer: (p: Passo) => void }) {
  const atual = etapa.status === "comprovada" ? PASSOS.length : PASSOS.findIndex((p) => p.id === etapa.passo);
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label="Passos da etapa">
      {PASSOS.map((p, i) => {
        const feito = i < atual;
        const agora = i === atual;
        const selecionado = p.id === visto;
        return (
          <li key={p.id} className="relative">
            {i > 0 && (
              <span aria-hidden="true" className={cn("absolute right-1/2 top-4 h-px w-full", i <= atual ? "bg-primary" : "bg-border")} />
            )}
            <button
              type="button"
              onClick={() => aoVer(p.id)}
              aria-pressed={selecionado}
              className={cn(
                "relative flex w-full flex-col items-center rounded-lg px-1 py-1 text-center transition-colors duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre",
                selecionado ? "bg-secondary/60" : "hover:bg-secondary/40",
              )}
            >
              <span
                className={cn(
                  "relative grid h-6 w-6 place-items-center rounded-full border text-[10px]",
                  feito && "border-primary bg-primary text-primary-foreground",
                  agora && "border-2 border-marca-cobre bg-card",
                  !feito && !agora && "border-border bg-card",
                )}
              >
                {feito ? <Check className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" /> : agora ? <span className="h-2 w-2 rounded-full bg-marca-cobre" /> : null}
              </span>
              <span className={cn("mt-1.5 text-xs", selecionado || agora ? "font-medium text-foreground" : "text-muted-foreground")}>
                {p.rotulo}
                <span className="sr-only">{feito ? ", feito" : agora ? ", passo atual" : ""}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function PedirAjuste({ aberto, aoFechar, aoEnviar, enviando }: { aberto: boolean; aoFechar: () => void; aoEnviar: (motivo: string) => void; enviando: boolean }) {
  const [motivo, setMotivo] = useState("");
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pedir ajuste da etapa</DialogTitle>
          <DialogDescription>O líder técnico vê o seu pedido e decide se mantém a etapa ou troca por outra.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="motivo-ajuste">O que precisa mudar?</Label>
          <Textarea
            id="motivo-ajuste"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={300}
            placeholder="Ex.: já uso Docker no dia a dia, o que travou foi só a rede entre os contêineres."
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button variant="destaque" disabled={!motivo.trim() || enviando} onClick={() => aoEnviar(motivo.trim())}>
            Enviar pedido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export const CartaoEtapa = forwardRef<
  HTMLElement,
  {
    etapa: EtapaDaTrilha;
    selecionada?: boolean;
    recente?: boolean;
    /** Sem ações: a visão do líder. */
    aoAgir?: (acao: AcaoEtapa, motivo?: string) => void;
    agindo?: boolean;
  }
>(function CartaoEtapa({ etapa, selecionada, recente, aoAgir, agindo }, ref) {
  const [pedindoAjuste, setPedindoAjuste] = useState(false);
  const [visto, setVisto] = useState<Passo>(etapa.status === "comprovada" ? "entender" : etapa.passo);
  // Quando a pessoa avança, o cartão acompanha o passo novo.
  useEffect(() => {
    if (etapa.status !== "comprovada") setVisto(etapa.passo);
  }, [etapa.passo, etapa.status]);
  const textoDoPasso = etapa.passos[visto];
  const materiaisDoPasso = etapa.materiais.filter((m) => m.passo === visto);
  const ehOAtual = etapa.status !== "comprovada" && visto === etapa.passo;
  const rotuloDoVisto = PASSOS.find((p) => p.id === visto)?.rotulo;

  return (
    <article
      ref={ref}
      className={cn(
        "animate-surgir rounded-2xl border bg-card p-5 transition-shadow duration-200 motion-reduce:animate-none",
        selecionada && "border-marca-cobre shadow-md",
        recente && "border-marca-cobre",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{ROTULO_ORIGEM[etapa.origem]}</p>
          <h3 className="mt-1 text-lg font-semibold text-foreground">{etapa.tecnologia}</h3>
        </div>
        {etapa.status === "comprovada" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
            <Check className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            Comprovada {etapa.comprovada_em && `em ${dataCurta(etapa.comprovada_em)}`}
          </span>
        )}
        {etapa.status === "pausada" && <span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">Pausada</span>}
        {etapa.status === "ajuste_pedido" && (
          <span className="rounded-full border border-dashed border-primary px-3 py-1 text-xs text-primary">Ajuste pedido</span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{etapa.objetivo}</p>

      {etapa.motivo && (
        <p className="mt-3 flex gap-2 rounded-xl border border-dashed p-3 text-sm text-foreground">
          <Crosshair className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
          <span>
            <span className="font-medium">Por que esta etapa: </span>
            {etapa.motivo}
          </span>
        </p>
      )}

      <div className="mt-5">
        <Passos etapa={etapa} visto={visto} aoVer={setVisto} />
      </div>

      {textoDoPasso && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="rounded-xl bg-secondary/40 p-3 text-sm text-foreground">
            <span className="font-medium">{ehOAtual ? "Agora" : rotuloDoVisto}: </span>
            {textoDoPasso}
          </p>
          <MateriaisDoPasso materiais={materiaisDoPasso} />
        </div>
      )}

      {etapa.status === "ajuste_pedido" && etapa.ajuste_motivo && (
        <p className="mt-3 flex gap-2 text-sm text-muted-foreground">
          <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Pedido: "{etapa.ajuste_motivo}". O líder técnico vai responder.</span>
        </p>
      )}

      {etapa.conteudo && etapa.materiais.length === 0 && (
        <a
          href={etapa.conteudo.url}
          target="_blank"
          rel="noreferrer"
          className="group mt-4 flex items-center gap-3 rounded-xl border p-3 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
        >
          <BookOpen className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-foreground">{etapa.conteudo.titulo}</span>
            <span className="block text-xs text-muted-foreground">
              {etapa.conteudo.fornecedor}
              {etapa.conteudo.duracao_min ? ` · cerca de ${etapa.conteudo.duracao_min} min` : ""}
            </span>
          </span>
          <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" strokeWidth={1.5} aria-hidden="true" />
          <span className="sr-only">(abre em nova aba)</span>
        </a>
      )}

      {etapa.status === "comprovada" && etapa.prova && (
        <a href={etapa.prova} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm text-primary hover:underline">
          Ver o card que comprovou
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        </a>
      )}

      {aoAgir && etapa.status !== "comprovada" && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {etapa.status === "ativa" && etapa.passo !== "comprovar" && (
            <Button variant="destaque" size="sm" className="gap-2" disabled={agindo} onClick={() => aoAgir("avancar")}>
              <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Concluí este passo
            </Button>
          )}
          {etapa.status === "ativa" && etapa.passo === "comprovar" && (
            <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <Telescope className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
              Aguardando um card seu que comprove a etapa
            </span>
          )}
          {etapa.status === "pausada" ? (
            <Button variant="outline" size="sm" className="gap-2" disabled={agindo} onClick={() => aoAgir("retomar")}>
              <Play className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Retomar
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="gap-2" disabled={agindo} onClick={() => aoAgir("pausar")}>
                <Pause className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Pausar
              </Button>
              {etapa.status === "ativa" && (
                <Button variant="ghost" size="sm" className="gap-2" disabled={agindo} onClick={() => setPedindoAjuste(true)}>
                  <MessageSquareText className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Pedir ajuste
                </Button>
              )}
            </>
          )}
        </div>
      )}

      {aoAgir && (
        <PedirAjuste
          aberto={pedindoAjuste}
          enviando={!!agindo}
          aoFechar={() => setPedindoAjuste(false)}
          aoEnviar={(motivo) => {
            aoAgir("pedir-ajuste", motivo);
            setPedindoAjuste(false);
          }}
        />
      )}
    </article>
  );
});
