// Classifica (ou reclassifica) uma competência na hierarquia categoria >
// especialização. A classificação é da competência e vale em todos os modelos.

import { useState } from "react";
import { FolderTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CamposHierarquia, classificacaoCompleta } from "./CamposHierarquia";
import type { CardCompetencia, Classificacao } from "../api";

export function ClassificarCompetenciaDialog({
  competencia,
  salvando,
  aoClassificar,
}: {
  competencia: CardCompetencia["competencias"];
  salvando: boolean;
  aoClassificar: (classificacao: Classificacao, fechar: () => void) => void;
}) {
  const atual: Classificacao = {
    tipo: competencia.tipo,
    categoria: competencia.especializacoes?.categorias?.nome ?? "",
    especializacao: competencia.especializacoes?.nome ?? "",
  };
  const [aberto, setAberto] = useState(false);
  const [valor, setValor] = useState(atual);
  const semClassificacao = !competencia.especializacoes;

  return (
    <Dialog open={aberto} onOpenChange={(v) => { setAberto(v); if (v) setValor(atual); }}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 gap-1.5 px-2 text-xs",
            semClassificacao ? "bg-[#FFFAEB] text-[#B54708] hover:bg-[#FEF0C7] hover:text-[#B54708] dark:bg-[#FDB022]/15 dark:text-[#FDB022] dark:hover:bg-[#FDB022]/25 dark:hover:text-[#FDB022]" : "text-muted-foreground",
          )}
        >
          <FolderTree className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          {semClassificacao ? "Classificar" : "Mudar categoria"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Onde fica {competencia.nome}?</DialogTitle>
          <DialogDescription>
            Escolha a categoria e a especialização. A mudança vale para todos os modelos que usam esta competência.
          </DialogDescription>
        </DialogHeader>
        <CamposHierarquia valor={valor} aoMudar={setValor} tipoFixo={competencia.tipo} />
        <DialogFooter>
          <Button
            variant="destaque"
            disabled={!classificacaoCompleta(valor) || salvando}
            onClick={() => aoClassificar(valor, () => setAberto(false))}
          >
            {salvando ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
