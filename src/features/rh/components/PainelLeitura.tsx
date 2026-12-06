// Painel da leitura dos documentos pela IA, na conferência. Três estados:
// sem documentos (leva para o envio), pronto para ler (explica as etapas) e
// leitura concluída (resume o que foi encontrado).

import { Link } from "react-router-dom";
import { CheckCircle2, CircleDashed, FileText, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ResultadoLeitura } from "../api";

const ETAPAS = [
  "Extrai o texto de cada documento",
  "Propõe missão, valores e cargos",
  "Confere se cada trecho citado existe no documento",
];

interface Props {
  documentosEnviados: number;
  lendo: boolean;
  leitura: ResultadoLeitura | null;
  aoLer: () => void;
}

function Encontrado({ rotulo, valor, ok }: { rotulo: string; valor: string; ok: boolean }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl bg-muted/40 px-3 py-2 text-sm">
      <span className="flex items-center gap-2">
        {ok ? (
          <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <CircleDashed className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        )}
        {rotulo}
      </span>
      <span className={cn("text-xs", ok ? "font-medium text-foreground" : "text-muted-foreground")}>{valor}</span>
    </li>
  );
}

export function PainelLeitura({ documentosEnviados, lendo, leitura, aoLer }: Props) {
  if (documentosEnviados === 0 && !leitura) {
    return (
      <div className="space-y-4 rounded-2xl bg-card p-5 shadow-sm">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <FileText className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div>
          <p className="font-medium">Ainda não há documentos</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Envie o documento de missão e valores para a IA propor o conteúdo. Ou preencha tudo à mão nesta tela.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link to="/rh/documentos">Enviar documentos</Link>
        </Button>
      </div>
    );
  }

  if (leitura && !lendo) {
    const proposta = leitura.proposta;
    const cargos = proposta?.cargos.length ?? 0;
    return (
      <div className="space-y-4 rounded-2xl bg-card p-5 shadow-sm" aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <CheckCircle2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <p className="font-medium">Leitura concluída</p>
            <p className="text-xs text-muted-foreground">O que foi encontrado já está preenchido na tela.</p>
          </div>
        </div>
        {proposta ? (
          <ul className="space-y-2">
            <Encontrado rotulo="Missão" valor={proposta.missao ? "Encontrada" : "Não encontrada"} ok={!!proposta.missao} />
            <Encontrado rotulo="Valores" valor={proposta.valores ? "Encontrados" : "Não encontrados"} ok={!!proposta.valores} />
            <Encontrado rotulo="Cargos" valor={cargos ? `${cargos} encontrado(s)` : "Nenhum: use a trilha padrão"} ok={cargos > 0} />
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">A IA não fez proposta desta vez. Preencha à mão ou tente de novo.</p>
        )}
        <Button variant="outline" className="w-full gap-2" onClick={aoLer}>
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Ler de novo
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl bg-card p-5 shadow-sm" aria-live="polite" aria-busy={lendo}>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-marca-cobre text-marca-preto">
          {lendo ? (
            <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Sparkles className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          )}
        </span>
        <div>
          <p className="font-medium">{lendo ? "Lendo os documentos..." : "Leitura com IA"}</p>
          <p className="text-xs text-muted-foreground">
            {lendo ? "Pode levar até 2 minutos. Dá para revisar os campos enquanto isso." : `${documentosEnviados} documento(s) pronto(s) para ler.`}
          </p>
        </div>
      </div>

      <ol className="space-y-2">
        {ETAPAS.map((etapa, i) => (
          <li key={etapa} className="flex items-start gap-3 text-sm">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold text-muted-foreground">
              {i + 1}
            </span>
            <span className={lendo ? "text-muted-foreground" : ""}>{etapa}</span>
          </li>
        ))}
      </ol>

      <Button variant="destaque" size="lg" className="w-full gap-2" onClick={aoLer} disabled={lendo}>
        {lendo ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
        {lendo ? "Lendo..." : "Ler documentos com IA"}
      </Button>
      <p className="text-xs text-muted-foreground">Nada é gravado antes de você confirmar a conferência.</p>
    </div>
  );
}
