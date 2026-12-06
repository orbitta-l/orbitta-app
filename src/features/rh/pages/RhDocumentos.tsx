// Passo 1 do RH: envio dos documentos da empresa (RI01). Desenho de "mesa de
// arquivos": cabeçalho claro com o que enviar, área de envio larga e os
// documentos em blocos. Basta a missão e os valores.

import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle, Clock, FileText, Trash2, TriangleAlert } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Consulta } from "@/shared/ui/Pagina";
import { ZonaDeEnvio } from "@/shared/ui/ZonaDeEnvio";
import { mensagemDeErro } from "@/shared/lib/erros";
import { JornadaRh } from "../components/JornadaRh";
import { useDocumentos, useEnviarDocumentos, useRemoverDocumento } from "../hooks";

const SITUACAO = {
  pendente: { texto: "Aguardando leitura", icone: Clock, cor: "bg-muted text-muted-foreground" },
  lido: { texto: "Lido", icone: CheckCircle2, cor: "bg-primary/10 text-primary" },
  erro: { texto: "Não foi possível ler", icone: TriangleAlert, cor: "bg-[#FEF3F2] text-[#B42318]" },
} as const;

const formatarData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

const extensao = (tipo: string) => (tipo === "application/pdf" ? "PDF" : tipo === "text/markdown" ? "MD" : "TXT");

const TIPOS = [
  { nome: "Missão e valores", essencial: true },
  { nome: "Descrições de cargo", essencial: false },
  { nome: "Plano de carreira", essencial: false },
];

export default function RhDocumentos() {
  const { empresa } = useAuth();
  const { toast } = useToast();
  const documentos = useDocumentos();
  const enviar = useEnviarDocumentos(empresa?.id ?? "");
  const remover = useRemoverDocumento();
  const temDocumento = (documentos.data?.length ?? 0) > 0;

  const aoEscolher = (arquivos: File[]) =>
    enviar.mutate(arquivos, {
      onSuccess: () =>
        toast({ title: "Documentos enviados", description: "Na conferência, a plataforma lê os documentos e propõe o que encontrou." }),
      onError: (erro) => toast({ variant: "destructive", title: "Alguns arquivos não foram enviados", description: mensagemDeErro(erro) }),
    });

  return (
    <JornadaRh passo="documentos">
      <header className="grid gap-8 border-b pb-10 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <FileText className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-titulo text-2xl">Documentos</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Basta o documento de missão e valores. Se a empresa tiver descrições de cargo ou plano de carreira, envie também: os modelos
            ficam mais próximos da realidade dela.
          </p>
        </div>
        <ul className="flex flex-wrap gap-2 md:flex-col md:items-stretch" aria-label="Quais documentos enviar">
          {TIPOS.map((tipo) => (
            <li
              key={tipo.nome}
              className={cn(
                "flex items-center justify-between gap-6 rounded-full border px-4 py-2 text-sm",
                tipo.essencial && "border-primary/40 bg-primary/[0.04]",
              )}
            >
              <span className="flex items-center gap-2">
                <Circle className={cn("h-2.5 w-2.5", tipo.essencial ? "fill-primary text-primary" : "text-muted-foreground")} aria-hidden="true" />
                {tipo.nome}
              </span>
              <span className={cn("text-xs", tipo.essencial ? "font-semibold text-primary" : "text-muted-foreground")}>
                {tipo.essencial ? "Essencial" : "Opcional"}
              </span>
            </li>
          ))}
        </ul>
      </header>

      <div className="mt-10">
        <ZonaDeEnvio
          aceitar=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
          dica="PDF com texto selecionável, TXT ou MD, até 10 MB cada"
          enviando={enviar.isPending}
          aoEscolher={aoEscolher}
        />
      </div>

      <section aria-labelledby="titulo-enviados" className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="titulo-enviados" className="font-subtitulo text-xl">Enviados</h2>
          {temDocumento && (
            <Button asChild size="sm" className="gap-2">
              <Link to="/rh/conferencia">
                Ler na conferência
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
        <Consulta consulta={documentos}>
          {(lista) =>
            lista.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhum documento ainda. Comece pelo documento de missão e valores da empresa.
              </p>
            ) : (
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {lista.map((doc) => {
                  const situacao = SITUACAO[doc.status_extracao as keyof typeof SITUACAO] ?? SITUACAO.pendente;
                  return (
                    <li key={doc.id} className="group flex flex-col overflow-hidden rounded-2xl border bg-card">
                      <div className="relative flex h-28 items-center justify-center bg-muted/40">
                        <FileText className="h-10 w-10 text-muted-foreground" strokeWidth={1} aria-hidden="true" />
                        <span className="absolute left-3 top-3 rounded-md bg-background px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                          {extensao(doc.tipo_arquivo)}
                        </span>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="absolute right-2 top-2 bg-background/80" aria-label={`Remover ${doc.titulo}`}>
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover {doc.titulo}?</AlertDialogTitle>
                              <AlertDialogDescription>
                                O arquivo sai da plataforma. Cargos e modelos já confirmados continuam como estão.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Voltar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  remover.mutate(doc, {
                                    onError: (erro) => toast({ variant: "destructive", title: "Erro ao remover", description: mensagemDeErro(erro) }),
                                  })
                                }
                              >
                                Remover
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium" title={doc.titulo}>{doc.titulo}</p>
                          <p className="text-xs text-muted-foreground">Enviado em {formatarData(doc.criado_em)}</p>
                        </div>
                        <span className={cn("mt-auto flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", situacao.cor)}>
                          <situacao.icone className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                          {situacao.texto}
                        </span>
                        {doc.erro && <p className="text-xs text-[#B42318]">{doc.erro}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          }
        </Consulta>
      </section>
    </JornadaRh>
  );
}
