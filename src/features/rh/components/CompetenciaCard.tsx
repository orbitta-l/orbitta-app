// Card de uma competência do modelo de cargo (RI05): tipo, fontes, peso de 1 a 3
// e rubrica dos níveis M1 a M4. Editável só no rascunho.

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FontesLista } from "./FontesLista";
import { NIVEIS, type CardCompetencia, type Peso } from "../api";

const ROTULO_PESO: Record<Peso, string> = { 1: "Complementar", 2: "Importante", 3: "Essencial" };

interface Props {
  card: CardCompetencia;
  editavel: boolean;
  aoMudarPeso: (peso: Peso) => void;
  aoSalvarRubrica: (rubricaId: string, texto: string) => void;
  aoRemover: () => void;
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
      <Label htmlFor={`rubrica-${id}`} className="text-xs text-muted-foreground">{nivel}</Label>
      {editavel ? (
        <Textarea
          id={`rubrica-${id}`}
          rows={2}
          value={valor}
          placeholder="O que a pessoa faz neste nível, de forma observável"
          onChange={(e) => setValor(e.target.value)}
          onBlur={() => valor.trim() !== texto.trim() && aoSalvar(valor.trim())}
        />
      ) : (
        <p id={`rubrica-${id}`} className="text-sm">{texto}</p>
      )}
    </div>
  );
}

export function CompetenciaCard({ card, editavel, aoMudarPeso, aoSalvarRubrica, aoRemover }: Props) {
  const { competencias: competencia } = card;
  const rubricas = NIVEIS.map((nivel) => card.rubricas.find((r) => r.nivel === nivel)).filter((r) => !!r);
  const rubricaIncompleta = rubricas.length < 4 || rubricas.some((r) => !r!.acao_observavel.trim());

  return (
    <Card className="flex h-full flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-medium leading-tight">{competencia.nome}</h3>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge variant="outline">{competencia.tipo === "tecnica" ? "Técnica" : "Comportamental"}</Badge>
            {rubricaIncompleta && <Badge variant="destructive">Rubrica incompleta</Badge>}
          </div>
        </div>
        {editavel && (
          <Button variant="ghost" size="icon" aria-label={`Remover ${competencia.nome}`} onClick={aoRemover}>
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        )}
      </div>

      {competencia.descricao && <p className="text-sm text-muted-foreground">{competencia.descricao}</p>}

      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground" id={`peso-${card.id}`}>Peso no modelo</p>
        <ToggleGroup
          type="single"
          value={String(card.peso)}
          onValueChange={(valor) => valor && aoMudarPeso(Number(valor) as Peso)}
          disabled={!editavel}
          aria-labelledby={`peso-${card.id}`}
          className="justify-start"
        >
          {([1, 2, 3] as Peso[]).map((peso) => (
            <ToggleGroupItem key={peso} value={String(peso)} size="sm" className="px-3" aria-label={`Peso ${peso}, ${ROTULO_PESO[peso]}`}>
              {peso} · {ROTULO_PESO[peso]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {card.justificativa_peso && <p className="text-xs text-muted-foreground">Sugestão: {card.justificativa_peso}</p>}
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">Fontes</p>
        <FontesLista fontes={card.fontes} />
      </div>

      <Accordion type="single" collapsible defaultValue={rubricaIncompleta && editavel ? "rubrica" : undefined}>
        <AccordionItem value="rubrica" className="border-none">
          <AccordionTrigger className="py-2 text-sm">Rubrica (M1 a M4)</AccordionTrigger>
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
