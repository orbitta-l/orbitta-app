// Editor do modelo de cargo em cards (RI05 e RI15). O rascunho é editável:
// peso de cada competência, rubrica, cards novos ou removidos. Aprovar congela
// a versão; editar um modelo aprovado abre o rascunho da versão seguinte.

import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Code2, FolderTree, Lock, Pencil, Trash2, Users } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { Consulta } from "@/shared/ui/Pagina";
import { BarraDeAcoes } from "@/shared/ui/BarraDeAcoes";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { cn } from "@/lib/utils";
import { AdicionarCompetenciaDialog } from "../components/AdicionarCompetenciaDialog";
import { ApagarModeloDialog } from "../components/ApagarModeloDialog";
import { ClassificarCompetenciaDialog } from "../components/ClassificarCompetenciaDialog";
import { agruparPorHierarquia } from "../hierarquia";
import { CompetenciaCard } from "../components/CompetenciaCard";
import { ModeloViraCard, type ModeloAprovado } from "../components/ModeloViraCard";
import { JornadaRh } from "../components/JornadaRh";
import { useAbrirNovaVersao, useEditorModelo, useModelo } from "../hooks";
import type { ModeloDetalhado } from "../api";


function Numero({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div>
      <p className="text-2xl font-semibold">{valor}</p>
      <p className="text-xs text-muted-foreground">{rotulo}</p>
    </div>
  );
}

function Editor({ modelo }: { modelo: ModeloDetalhado }) {
  const { empresa } = useAuth();
  const avisar = useAvisoDeErro();
  const navigate = useNavigate();
  const acoes = useEditorModelo(modelo.id);
  const novaVersao = useAbrirNovaVersao();
  const editavel = modelo.status === "rascunho";
  // Depois de aprovar, a animação do modelo virando card (fotografia do que foi aprovado).
  const [aprovadoAgora, setAprovadoAgora] = useState<ModeloAprovado | null>(null);

  const cards = useMemo(
    () => [...modelo.modelo_competencias].sort((a, b) => b.peso - a.peso || a.ordem - b.ordem),
    [modelo.modelo_competencias],
  );
  const colunas = [
    { tipo: "tecnica", titulo: "Técnicas", icone: Code2, cards: cards.filter((c) => c.competencias.tipo === "tecnica") },
    { tipo: "comportamental", titulo: "Comportamentais", icone: Users, cards: cards.filter((c) => c.competencias.tipo === "comportamental") },
  ];
  const tecnicas = colunas[0].cards.length;
  const incompletas = cards.filter((c) => c.rubricas.filter((r) => r.acao_observavel.trim()).length < 4).length;
  const prontoParaAprovar = cards.length > 0 && incompletas === 0;
  const semClassificacao = cards.filter((c) => !c.competencias.especializacoes).length;
  const totalCategorias = new Set(cards.map((c) => c.competencias.especializacoes?.categorias?.nome).filter(Boolean)).size;

  const falhou = (titulo: string) => (erro: unknown) =>
    avisar(titulo, erro);
  const cbo = modelo.cargos.referencias_publicas;

  const abrirNovaVersao = () =>
    novaVersao.mutate(modelo.id, {
      onSuccess: (id) => navigate(`/rh/modelos/${id}`),
      onError: falhou("Não foi possível abrir a nova versão"),
    });

  return (
    <JornadaRh passo="modelos">
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4 gap-2">
        <Link to="/rh/cargos">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Cargos e modelos
        </Link>
      </Button>

      <header className="mb-8 rounded-3xl border p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Modelo de cargo · versão {modelo.versao} · {modelo.status === "rascunho" ? "rascunho" : modelo.status === "aprovado" ? "aprovado" : "versão antiga"}
            </p>
            <h1 className="mt-2 font-titulo text-2xl leading-snug">{modelo.cargos.nome}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {[
                cbo ? `Ocupação CBO ${cbo.codigo}, ${cbo.titulo}.` : "",
                modelo.gerado_por_ia && editavel ? "Gerado pela IA a partir dos documentos e das referências públicas; revise antes de aprovar." : "",
                modelo.resumo ?? "",
              ].filter(Boolean).join(" ")}
            </p>
          </div>
          {editavel && (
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
          )}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 border-t pt-6 sm:grid-cols-4">
          <Numero rotulo="Categorias" valor={totalCategorias} />
          <Numero rotulo="Técnicas" valor={tecnicas} />
          <Numero rotulo="Comportamentais" valor={cards.length - tecnicas} />
          <Numero rotulo="Essenciais (peso 3)" valor={cards.filter((c) => c.peso === 3).length} />
        </div>
      </header>

      {!editavel && (
        <Card className="mb-6 flex flex-wrap items-center gap-4 border-primary/30 bg-primary/[0.03] p-4">
          <Lock className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
          <p className="flex-1 text-sm">
            {modelo.status === "aprovado"
              ? `Esta é a versão que vale para o cargo${modelo.aprovado_em ? `, aprovada em ${new Date(modelo.aprovado_em).toLocaleDateString("pt-BR")}` : ""}. Para mudar, edite uma nova versão; esta continua valendo até você aprovar a outra.`
              : "Versão antiga, só para consulta."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <ApagarModeloDialog
              cargoId={modelo.cargo_id}
              cargoNome={modelo.cargos.nome}
              aoApagar={() => navigate("/rh/cargos")}
            />
            {modelo.status === "aprovado" && (
              <Button className="gap-2" disabled={novaVersao.isPending} onClick={abrirNovaVersao}>
                <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Editar nova versão
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Quadro em duas colunas (técnicas e comportamentais); em cada uma, a
          hierarquia categoria > especialização > competência, com os cards
          ordenados pelo peso. */}
      <div className="grid gap-8 lg:grid-cols-2">
        {colunas.map((coluna) => (
          <section key={coluna.tipo} aria-labelledby={`coluna-${coluna.tipo}`} className="rounded-3xl bg-muted/30 p-4 md:p-5">
            <div className="mb-4 flex items-center justify-between px-1">
              <h2 id={`coluna-${coluna.tipo}`} className="flex items-center gap-2 font-subtitulo text-lg">
                <coluna.icone className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
                {coluna.titulo}
              </h2>
              <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold">{coluna.cards.length}</span>
            </div>
            {coluna.cards.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-background px-4 py-10 text-center text-sm text-muted-foreground">
                Nenhuma competência {coluna.tipo === "tecnica" ? "técnica" : "comportamental"}.
                {editavel && " Adicione pelo botão no topo."}
              </p>
            ) : (
              <div className="space-y-6">
                {agruparPorHierarquia(coluna.cards).map((grupo) => (
                  <div key={grupo.categoria ?? "sem"}>
                    {/* A categoria some quando repete o título da coluna (ex.: Comportamentais). */}
                    {grupo.categoria?.toLowerCase() !== coluna.titulo.toLowerCase() && (
                      <h3
                        className={cn(
                          "mb-3 flex items-center gap-2 px-1 font-subtitulo text-base",
                          !grupo.categoria && "text-[#B54708] dark:text-[#FDB022]",
                        )}
                      >
                        <FolderTree className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        {grupo.categoria ?? "Sem classificação"}
                      </h3>
                    )}
                    <div className="space-y-5">
                      {grupo.especializacoes.map((esp) => (
                        // Trilho fino à esquerda: as competências orbitam a especialização.
                        <div key={esp.especializacao ?? "sem"} className="border-l border-primary/20 pl-3 md:pl-4">
                          <p className="-ml-[17px] mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:-ml-[21px]">
                            <span className="h-2 w-2 shrink-0 rounded-full border border-primary/60 bg-background" aria-hidden="true" />
                            {esp.especializacao ?? "Classifique para organizar o modelo"}
                          </p>
                          <ul className="space-y-4">
                            {esp.cards.map((card) => (
                              <li key={card.id}>
                                <CompetenciaCard
                                  card={card}
                                  editavel={editavel}
                                  aoMudarPeso={(peso) => acoes.mudarPeso.mutate({ cardId: card.id, peso }, { onError: falhou("Não foi possível mudar o peso") })}
                                  aoSalvarRubrica={(rubricaId, texto) =>
                                    acoes.salvarRubrica.mutate({ rubricaId, texto }, { onError: falhou("Não foi possível salvar a rubrica") })
                                  }
                                  aoRemover={() => acoes.removerCard.mutate(card.id, { onError: falhou("Não foi possível remover") })}
                                  acaoClassificar={
                                    editavel && (
                                      <ClassificarCompetenciaDialog
                                        competencia={card.competencias}
                                        salvando={acoes.classificar.isPending}
                                        aoClassificar={(classificacao, fechar) =>
                                          acoes.classificar.mutate(
                                            { competenciaId: card.competencias.id, classificacao },
                                            { onSuccess: fechar, onError: falhou("Não foi possível classificar") },
                                          )
                                        }
                                      />
                                    )
                                  }
                                />
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      {editavel && (
        <BarraDeAcoes
          estado={
            cards.length === 0
              ? "Adicione ao menos uma competência para aprovar."
              : incompletas > 0
                ? <span className="text-[#B54708] dark:text-[#FDB022]">Falta completar a rubrica de {incompletas} competência(s).</span>
                : semClassificacao > 0
                  ? <span className="text-[#B54708] dark:text-[#FDB022]">Rubricas completas. {semClassificacao} competência(s) ainda sem categoria; classifique para organizar o modelo.</span>
                  : "Tudo preenchido. Revise os pesos e aprove."
          }
        >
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
            disabled={acoes.aprovar.isPending || !prontoParaAprovar}
            onClick={() =>
              acoes.aprovar.mutate(undefined, {
                onSuccess: () =>
                  setAprovadoAgora({
                    cargo: modelo.cargos.nome,
                    versao: modelo.versao,
                    competencias: cards.map((c) => c.competencias.nome),
                    cbo: cbo?.codigo ?? null,
                  }),
                onError: falhou("Ainda não dá para aprovar"),
              })
            }
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Aprovar versão
          </Button>
        </BarraDeAcoes>
      )}
      <ModeloViraCard
        modelo={aprovadoAgora}
        aoVerAprovados={() => navigate("/rh/cargos?aba=aprovados")}
        aoFechar={() => setAprovadoAgora(null)}
      />
    </JornadaRh>
  );
}

export default function RhModeloEditor() {
  const { modeloId = "" } = useParams();
  const modelo = useModelo(modeloId);
  return <Consulta consulta={modelo}>{(dados) => <Editor modelo={dados} />}</Consulta>;
}
