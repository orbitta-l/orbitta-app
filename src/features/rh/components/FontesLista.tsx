// Lista as fontes de um item (cargo, missão, competência): trecho do documento,
// código CBO ou SFIA, ou "definida pelo RH". Mostra de onde cada coisa veio (RNF06).

import { BookOpen, FileText, Landmark, UserCog } from "lucide-react";
import { useDocumentos } from "../hooks";
import type { Fonte } from "../api";

const ICONE = { documento: FileText, cbo: Landmark, sfia: BookOpen, rh: UserCog };

export function FontesLista({ fontes, compacta = false }: { fontes: Fonte[]; compacta?: boolean }) {
  const documentos = useDocumentos();
  const tituloPorId = new Map((documentos.data ?? []).map((d) => [d.id, d.titulo]));

  if (fontes.length === 0) return <p className="text-xs text-muted-foreground">Sem fonte registrada.</p>;

  return (
    <ul className="space-y-1">
      {fontes.map((fonte, indice) => {
        const Icone = ICONE[fonte.tipo] ?? FileText;
        let rotulo: string;
        if (fonte.tipo === "documento" && fonte.referencia === "empresa") rotulo = "Missão e valores da empresa";
        else if (fonte.tipo === "documento") rotulo = tituloPorId.get(fonte.referencia) ?? "Documento do RH";
        else if (fonte.tipo === "cbo") rotulo = `CBO ${fonte.referencia}`;
        else if (fonte.tipo === "sfia") rotulo = `SFIA ${fonte.referencia}`;
        else rotulo = "Definida pelo RH";

        return (
          <li key={`${fonte.tipo}-${fonte.referencia}-${indice}`} className="flex gap-2 text-xs text-muted-foreground">
            <Icone className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>
              <span className="font-medium text-foreground/80">{rotulo}</span>
              {!compacta && fonte.trecho && <span className="italic">: "{fonte.trecho}"</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
