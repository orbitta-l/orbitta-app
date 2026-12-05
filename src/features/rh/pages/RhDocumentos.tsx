// Passo 1 do RH: envio dos documentos da empresa (RI01).

import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FileText, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { useDocumentos, useEnviarDocumentos, useRemoverDocumento } from "../hooks";

const ROTULO_STATUS = {
  pendente: { texto: "Aguardando leitura", variante: "secondary" },
  lido: { texto: "Lido", variante: "default" },
  erro: { texto: "Não foi possível ler", variante: "destructive" },
} as const;

export default function RhDocumentos() {
  const { empresa } = useAuth();
  const { toast } = useToast();
  const entrada = useRef<HTMLInputElement>(null);
  const documentos = useDocumentos();
  const enviar = useEnviarDocumentos(empresa?.id ?? "");
  const remover = useRemoverDocumento();

  const aoEscolher = (arquivos: FileList | null) => {
    if (!arquivos?.length) return;
    enviar.mutate(Array.from(arquivos), {
      onSuccess: () => toast({ title: "Documentos enviados", description: "Leia os documentos na conferência para ver a proposta." }),
      onError: (erro) => toast({ variant: "destructive", title: "Alguns arquivos não foram enviados", description: mensagemDeErro(erro) }),
      onSettled: () => {
        if (entrada.current) entrada.current.value = "";
      },
    });
  };

  return (
    <div className="mx-auto max-w-4xl p-6">
      <CabecalhoPagina
        titulo="Documentos da empresa"
        descricao="Envie missão e valores, descrições de cargo e o plano de carreira. PDFs com texto selecionável, ou arquivos TXT e MD, até 10 MB cada."
        acoes={
          <>
            <input
              ref={entrada}
              type="file"
              multiple
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              className="hidden"
              onChange={(e) => aoEscolher(e.target.files)}
            />
            <Button onClick={() => entrada.current?.click()} disabled={enviar.isPending} className="gap-2">
              <Upload className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {enviar.isPending ? "Enviando..." : "Enviar arquivos"}
            </Button>
            <Button asChild variant="outline" className="gap-2">
              <Link to="/rh/conferencia">
                Ir para a conferência
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      <Consulta consulta={documentos}>
        {(lista) =>
          lista.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              Nenhum documento ainda. Comece pela descrição dos cargos: é dela que saem os modelos.
            </Card>
          ) : (
            <ul className="space-y-2">
              {lista.map((doc) => {
                const status = ROTULO_STATUS[doc.status_extracao as keyof typeof ROTULO_STATUS] ?? ROTULO_STATUS.pendente;
                return (
                  <li key={doc.id}>
                    <Card className="flex items-center gap-3 p-4">
                      <FileText className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{doc.titulo}</p>
                        {doc.erro && <p className="text-xs text-destructive">{doc.erro}</p>}
                      </div>
                      <Badge variant={status.variante}>{status.texto}</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remover ${doc.titulo}`}
                        disabled={remover.isPending}
                        onClick={() =>
                          remover.mutate(doc, {
                            onError: (erro) => toast({ variant: "destructive", title: "Erro ao remover", description: mensagemDeErro(erro) }),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </Button>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )
        }
      </Consulta>
    </div>
  );
}
