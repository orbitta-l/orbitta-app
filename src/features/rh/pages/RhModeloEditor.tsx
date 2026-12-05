// Editor do modelo de cargo em cards (RI05 e RI15). O rascunho é editável:
// peso de cada competência, rubrica, cards novos ou removidos. Aprovar congela
// a versão; editar um modelo aprovado abre o rascunho da versão seguinte.

import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { AdicionarCompetenciaDialog } from "../components/AdicionarCompetenciaDialog";
import { CompetenciaCard } from "../components/CompetenciaCard";
import { useAbrirNovaVersao, useEditorModelo, useModelo } from "../hooks";
import type { ModeloDetalhado } from "../api";

const ROTULO_STATUS = { rascunho: "Rascunho", aprovado: "Aprovado", arquivado: "Versão antiga" } as const;

function Resumo({ modelo }: { modelo: ModeloDetalhado }) {
  const cards = modelo.modelo_competencias;
  const tecnicas = cards.filter((c) => c.competencias.tipo === "tecnica").length;
  const somaPesos = cards.reduce((soma, c) => soma + c.peso, 0);
  const essenciais = cards.filter((c) => c.peso === 3).length;

  return (
    <Card className="mb-6 grid grid-cols-2 gap-4 p-5 text-sm sm:grid-cols-4">
      <div><p className="text-muted-foreground">Técnicas</p><p className="text-lg font-medium">{tecnicas}</p></div>
      <div><p className="text-muted-foreground">Comportamentais</p><p className="text-lg font-medium">{cards.length - tecnicas}</p></div>
      <div><p className="text-muted-foreground">Essenciais (peso 3)</p><p className="text-lg font-medium">{essenciais}</p></div>
      <div><p className="text-muted-foreground">Soma dos pesos</p><p className="text-lg font-medium">{somaPesos}</p></div>
    </Card>
  );
}

function Editor({ modelo }: { modelo: ModeloDetalhado }) {
  const { empresa } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const acoes = useEditorModelo(modelo.id);
  const novaVersao = useAbrirNovaVersao();
  const editavel = modelo.status === "rascunho";

  const cards = useMemo(
    () => [...modelo.modelo_competencias].sort((a, b) => b.peso - a.peso || a.ordem - b.ordem),
    [modelo.modelo_competencias],
  );
  const falhou = (titulo: string) => (erro: unknown) =>
    toast({ variant: "destructive", title: titulo, description: mensagemDeErro(erro) });

  const cbo = modelo.cargos.referencias_publicas;

  return (
    <div className="mx-auto max-w-6xl p-6">
      <Button asChild variant="ghost" size="sm" className="mb-2 gap-2">
        <Link to="/rh/cargos">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Cargos e modelos
        </Link>
      </Button>

      <CabecalhoPagina
        titulo={`${modelo.cargos.nome} · versão ${modelo.versao}`}
        descricao={[
          cbo ? `CBO ${cbo.codigo} ${cbo.titulo}.` : "",
          modelo.gerado_por_ia ? "Gerado pela IA a partir dos documentos e das referências; revise antes de aprovar." : "",
          modelo.resumo ?? "",
        ].filter(Boolean).join(" ")}
        acoes={
          <>
            <Badge variant={editavel ? "secondary" : "default"} className="self-center">{ROTULO_STATUS[modelo.status]}</Badge>
            {editavel && (
              <>
                <AdicionarCompetenciaDialog
                  jaNoModelo={new Set(cards.map((c) => c.competencias.id))}
                  salvando={acoes.adicionarCard.isPending}
                  aoAdicionar={(competencia, fechar) =>
                    acoes.adicionarCard.mutate(
                      { empresaId: empresa?.id ?? "", modeloId: modelo.id, ordem: cards.length, competencia },
                      { onSuccess: fechar, onError: falhou("Não foi possível adicionar") },
                    )
                  }
                />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="gap-2">
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Descartar rascunho
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Descartar este rascunho?</AlertDialogTitle>
                      <AlertDialogDescription>As mudanças desta versão se perdem. A versão aprovada, se houver, continua valendo.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Voltar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => acoes.descartar.mutate(undefined, { onSuccess: () => navigate("/rh/cargos"), onError: falhou("Não foi possível descartar") })}
                      >
                        Descartar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <Button
                  className="gap-2"
                  disabled={acoes.aprovar.isPending || cards.length === 0}
                  onClick={() =>
                    acoes.aprovar.mutate(undefined, {
                      onSuccess: () => toast({ title: "Modelo aprovado", description: "Esta versão passa a valer para o cargo." }),
                      onError: falhou("Ainda não dá para aprovar"),
                    })
                  }
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Aprovar versão
                </Button>
              </>
            )}
            {modelo.status === "aprovado" && (
              <Button
                className="gap-2"
                disabled={novaVersao.isPending}
                onClick={() =>
                  novaVersao.mutate(modelo.id, {
                    onSuccess: (id) => navigate(`/rh/modelos/${id}`),
                    onError: falhou("Não foi possível abrir a nova versão"),
                  })
                }
              >
                <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Editar (nova versão)
              </Button>
            )}
          </>
        }
      />

      <Resumo modelo={modelo} />

      {cards.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          O modelo ainda não tem competências. Adicione pelo botão acima.
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <li key={card.id}>
              <CompetenciaCard
                card={card}
                editavel={editavel}
                aoMudarPeso={(peso) => acoes.mudarPeso.mutate({ cardId: card.id, peso }, { onError: falhou("Não foi possível mudar o peso") })}
                aoSalvarRubrica={(rubricaId, texto) =>
                  acoes.salvarRubrica.mutate({ rubricaId, texto }, { onError: falhou("Não foi possível salvar a rubrica") })
                }
                aoRemover={() => acoes.removerCard.mutate(card.id, { onError: falhou("Não foi possível remover") })}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function RhModeloEditor() {
  const { modeloId = "" } = useParams();
  const modelo = useModelo(modeloId);
  return <Consulta consulta={modelo}>{(dados) => <Editor modelo={dados} />}</Consulta>;
}
