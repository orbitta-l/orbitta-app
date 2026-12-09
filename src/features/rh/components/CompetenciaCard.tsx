// Card de uma competência do modelo de cargo (RI05): tipo, fontes, peso de 1 a 3
// e rubrica dos níveis M1 a M4. Editável só no rascunho.

import { useEffect, useState, type ReactNode } from "react";
import { Code2, Trash2, Users } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { FontesLista } from "./FontesLista";
import { NIVEIS, type CardCompetencia, type Peso } from "../api";

const ROTULO_PESO: Record<Peso, string> = { 1: "Complementar", 2: "Importante", 3: "Essencial" };
const ROTULO_NIVEL: Record<string, string> = {
  M1: "M1 · início no cargo",
  M2: "M2 · com autonomia",
  M3: "M3 · referência no time",
  M4: "M4 · pronto para o próximo cargo",
};

interface Props {
  card: CardCompetencia;
  editavel: boolean;
  aoMudarPeso: (peso: Peso) => void;
  aoSalvarRubrica: (rubricaId: string, texto: string) => void;
  aoRemover: () => void;
  /** Ação de classificar na hierarquia (só no rascunho). */
  acaoClassificar?: ReactNode;
}

function CampoRubrica({ id, nivel, texto, editavel, aoSalvar }: {
  id: string;
  nivel: string;
  texto: string;
  editavel: boolean;
  aoSalvar: (texto: string) => void;
}) {
  const [valor, setValor] = useState(texto);
  useEffect(() => setValor(texto), [texto]);

  return (
    <div className="space-y-1">
      <Label htmlFor={`rubrica-${id}`} className="text-xs font-medium text-muted-foreground">{ROTULO_NIVEL[nivel] ?? nivel}</Label>
      {editavel ? (
        <Textarea
          id={`rubrica-${id}`}
          rows={2}
          value={valor}
          placeholder="O que a pessoa faz neste nível, de um jeito que dá para observar no trabalho"
          className={cn(!valor.trim() && "border-dashed")}
          onChange={(e) => setValor(e.target.value)}
          onBlur={() => valor.trim() !== texto.trim() && aoSalvar(valor.trim())}
        />
      ) : (
        <p id={`rubrica-${id}`} className="text-sm leading-relaxed">{texto}</p>
      )}
    </div>
  );
}

export function CompetenciaCard({ card, editavel, aoMudarPeso, aoSalvarRubrica, aoRemover, acaoClassificar }: Props) {
  const { competencias: competencia } = card;
  const rubricas = NIVEIS.map((nivel) => card.rubricas.find((r) => r.nivel === nivel)).filter((r) => !!r);
  const preenchidos = rubricas.filter((r) => r!.acao_observavel.trim()).length;
  const incompleta = preenchidos < 4;
  const tecnica = competencia.tipo === "tecnica";
  const IconeTipo = tecnica ? Code2 : Users;

  return (
    <Card className={cn("flex h-full flex-col gap-4 p-5", incompleta && editavel && "border-[#B54708]/40 dark:border-[#FDB022]/40")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <IconeTipo className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            {tecnica ? "Técnica" : "Comportamental"}
          </p>
          <h3 className="mt-1 font-semibold leading-tight">{competencia.nome}</h3>
          {acaoClassificar && <div className="-ml-2 mt-1">{acaoClassificar}</div>}
        </div>
        {editavel && (
          <Button variant="ghost" size="icon" className="-mr-2 -mt-2" aria-label={`Remover ${competencia.nome}`} onClick={aoRemover}>
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        )}
      </div>

      {competencia.descricao && <p className="text-sm text-muted-foreground">{competencia.descricao}</p>}

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground" id={`peso-${card.id}`}>Peso no modelo</p>
        <ToggleGroup
          type="single"
          value={String(card.peso)}
          onValueChange={(valor) => valor && aoMudarPeso(Number(valor) as Peso)}
          disabled={!editavel}
          aria-labelledby={`peso-${card.id}`}
          className="grid grid-cols-3 gap-1 rounded-lg bg-muted/40 p-1"
        >
          {([1, 2, 3] as Peso[]).map((peso) => (
            <ToggleGroupItem
              key={peso}
              value={String(peso)}
              size="sm"
              className="h-auto flex-col gap-0 rounded-md py-1.5 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              aria-label={`Peso ${peso}, ${ROTULO_PESO[peso]}`}
            >
              <span className="text-sm font-semibold">{peso}</span>
              <span>{ROTULO_PESO[peso]}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {card.justificativa_peso && <p className="text-xs leading-relaxed text-muted-foreground">Por que este peso: {card.justificativa_peso}</p>}
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">De onde vem</p>
        <FontesLista fontes={card.fontes} />
      </div>

      <Accordion type="single" collapsible defaultValue={incompleta && editavel ? "rubrica" : undefined} className="mt-auto">
        <AccordionItem value="rubrica" className="border-t border-b-0">
          <AccordionTrigger className="py-3 text-sm hover:no-underline">
            <span className="flex items-center gap-2">
              Rubrica
              <span className={cn("rounded-full px-2 py-0.5 text-xs", incompleta ? "bg-[#FFFAEB] text-[#B54708] dark:bg-[#FDB022]/15 dark:text-[#FDB022]" : "bg-muted text-muted-foreground")}>
                {preenchidos} de 4 níveis
              </span>
            </span>
          </AccordionTrigger>
          <AccordionContent className="space-y-3">
            {rubricas.map((r) => (
              <CampoRubrica
                key={r!.id}
                id={r!.id}
                nivel={r!.nivel}
                texto={r!.acao_observavel}
                editavel={editavel}
                aoSalvar={(texto) => aoSalvarRubrica(r!.id, texto)}
              />
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </Card>
  );
}
