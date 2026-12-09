// Aba Tarefas da ficha do liderado (ADR 0015): cards em andamento, a fazer e
// concluídos, com o link do Jira e a marca de registro. Só contagem e lista:
// "sem registro" é lembrete, nunca nota.

import { ExternalLink } from "lucide-react";
import { Consulta } from "@/shared/ui/Pagina";
import { useTarefasDaPessoa } from "../hooks";

const GRUPOS = [
  { status: "em_andamento", titulo: "Em andamento" },
  { status: "a_fazer", titulo: "A fazer" },
  { status: "concluido", titulo: "Concluídas" },
] as const;

export function TarefasDoLiderado({ pessoaId }: { pessoaId: string }) {
  const consulta = useTarefasDaPessoa(pessoaId);
  return (
    <Consulta consulta={consulta}>
      {(tarefas) =>
        tarefas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum card no quadro com este liderado como responsável.</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {GRUPOS.map((g) => {
              const doGrupo = tarefas.filter((t) => t.status === g.status);
              return (
                <section key={g.status} aria-label={g.titulo} className="rounded-2xl border bg-card p-5">
                  <h3 className="font-subtitulo text-lg">
                    {g.titulo} <span className="text-sm text-muted-foreground">({doGrupo.length})</span>
                  </h3>
                  {doGrupo.length === 0 ? (
                    <p className="mt-2 text-sm text-muted-foreground">Nenhum.</p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {doGrupo.map((t) => (
                        <li key={t.id} className="text-sm">
                          <a href={t.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                            {t.chave}
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                          </a>
                          <span className="text-muted-foreground"> · {t.titulo}</span>
                          <span className="block text-xs text-muted-foreground">
                            {t.registrado ? (t.tecnologias.join(", ") || "Registrado") : g.status === "concluido" ? "Sem registro" : "Ainda sem registro"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )
      }
    </Consulta>
  );
}
