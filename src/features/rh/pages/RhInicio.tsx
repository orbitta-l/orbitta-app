// Visão geral do RH: os quatro passos da ingestão, com o progresso salvo no
// próprio banco (documentos lidos, cargos confirmados, modelos aprovados, líderes).

import { Link } from "react-router-dom";
import { CheckCircle2, Circle, FileText, Layers, ListChecks, UserPlus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoPagina, Carregando } from "@/shared/ui/Pagina";
import { useCargos, useDocumentos, useEmpresa, useLideres } from "../hooks";

interface Passo {
  titulo: string;
  descricao: string;
  situacao: string;
  concluido: boolean;
  rota: string;
  acao: string;
  icone: LucideIcon;
}

export default function RhInicio() {
  const { empresa: empresaSessao } = useAuth();
  const documentos = useDocumentos();
  const empresa = useEmpresa();
  const cargos = useCargos();
  const lideres = useLideres();

  if (documentos.isLoading || empresa.isLoading || cargos.isLoading || lideres.isLoading) return <Carregando />;

  const lidos = (documentos.data ?? []).filter((d) => d.status_extracao === "lido").length;
  const listaCargos = cargos.data ?? [];
  const aprovados = listaCargos.filter((c) => c.modelos_cargo.some((m) => m.status === "aprovado")).length;
  const conferido = !!empresa.data?.missao || listaCargos.length > 0;

  const passos: Passo[] = [
    {
      titulo: "Enviar documentos",
      descricao: "Missão e valores, descrições de cargo e plano de carreira, em PDF ou texto.",
      situacao: `${lidos} documento(s) lido(s)`,
      concluido: lidos > 0,
      rota: "/rh/documentos",
      acao: "Enviar documentos",
      icone: FileText,
    },
    {
      titulo: "Conferir missão, valores e cargos",
      descricao: "A plataforma lê os documentos e propõe; você confirma ou corrige, vendo o trecho de origem.",
      situacao: conferido ? `${listaCargos.length} cargo(s) confirmado(s)` : "Ainda não conferido",
      concluido: conferido,
      rota: "/rh/conferencia",
      acao: "Conferir",
      icone: ListChecks,
    },
    {
      titulo: "Montar os modelos de cargo",
      descricao: "Competências com fontes, rubrica e peso de cada uma, editadas em cards e aprovadas por você.",
      situacao: `${aprovados} de ${listaCargos.length} cargo(s) com modelo aprovado`,
      concluido: listaCargos.length > 0 && aprovados === listaCargos.length,
      rota: "/rh/cargos",
      acao: "Ver cargos e modelos",
      icone: Layers,
    },
    {
      titulo: "Convidar os líderes técnicos",
      descricao: "Cada líder cria o próprio time e cadastra os liderados.",
      situacao: `${lideres.data?.length ?? 0} líder(es) convidado(s)`,
      concluido: (lideres.data?.length ?? 0) > 0,
      rota: "/rh/lideres",
      acao: "Convidar líderes",
      icone: UserPlus,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl p-6">
      <CabecalhoPagina
        titulo={`RH · ${empresaSessao?.nome ?? ""}`}
        descricao="A base do ORBITTA começa aqui: os documentos da empresa viram modelos de cargo com competências comprovadas por fontes."
      />
      <ol className="space-y-4">
        {passos.map((passo, indice) => {
          const Estado = passo.concluido ? CheckCircle2 : Circle;
          return (
            <li key={passo.rota}>
              <Card className="flex flex-wrap items-center gap-4 p-5">
                <Estado
                  className={passo.concluido ? "h-6 w-6 text-primary" : "h-6 w-6 text-muted-foreground"}
                  strokeWidth={1.5}
                  aria-label={passo.concluido ? "Concluído" : "Pendente"}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">
                    {indice + 1}. {passo.titulo}
                  </p>
                  <p className="text-sm text-muted-foreground">{passo.descricao}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{passo.situacao}</p>
                </div>
                <Button asChild variant={passo.concluido ? "outline" : "default"} className="gap-2">
                  <Link to={passo.rota}>
                    <passo.icone className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    {passo.acao}
                  </Link>
                </Button>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
