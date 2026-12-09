// Passo 3 do RH: modelos de cargo em duas camadas (ADR 0009).
//   Escada de carreira: degraus e peso de cada comportamento por degrau.
//   Perfis técnicos: competências técnicas de cada categoria.
//   Modelos valendo: a soma das duas, um por degrau e perfil, montada na aprovação.

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Eye, Layers, Plus, Rows3, Shapes, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Consulta } from "@/shared/ui/Pagina";
import { EscadaDeCarreira } from "../components/EscadaDeCarreira";
import { JornadaRh } from "../components/JornadaRh";
import { PerfisTecnicos } from "../components/PerfisTecnicos";
import { SeloDoModelo } from "../components/FluxoDeFontes";
import { useEscadas, useModelosCompostos, usePerfis } from "../hooks";

function CartaoDaAba({ valor, icone: Icone, titulo, resumo, descricao }: {
  valor: string;
  icone: typeof Layers;
  titulo: string;
  resumo: string;
  descricao: string;
}) {
  return (
    <TabsTrigger
      value={valor}
      className={cn(
        "flex h-auto flex-col items-stretch gap-2 rounded-2xl border bg-card p-5 text-left font-normal text-foreground shadow-none",
        "data-[state=active]:border-primary data-[state=active]:bg-primary/[0.04] data-[state=active]:shadow-none",
        "hover:border-primary/40",
      )}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-medium">
          <Icone className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
          {titulo}
        </span>
        <span className="text-xs text-muted-foreground">{resumo}</span>
      </span>
      <span className="whitespace-normal text-xs text-muted-foreground">{descricao}</span>
    </TabsTrigger>
  );
}

/** Desenho da composição: degrau + perfil técnico = modelo do cargo. */
function Composicao() {
  const peca = "rounded-xl border bg-card px-4 py-3 text-sm";
  return (
    <div className="flex flex-wrap items-center gap-3" aria-label="Como o modelo de cargo é montado">
      <div className={peca}>
        <p className="text-xs text-muted-foreground">Degrau da escada</p>
        <p className="font-medium">Especialista I</p>
        <p className="text-xs text-muted-foreground">Liderança peso 4 · M3</p>
      </div>
      <Plus className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
      <div className={peca}>
        <p className="text-xs text-muted-foreground">Perfil técnico</p>
        <p className="font-medium">Desenvolvimento Web</p>
        <p className="text-xs text-muted-foreground">APIs REST peso 4 · ...</p>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
      <div className={cn(peca, "border-primary bg-primary/[0.04]")}>
        <p className="text-xs text-muted-foreground">Modelo do cargo</p>
        <p className="font-medium">Especialista I em Desenvolvimento Web</p>
        <p className="text-xs text-muted-foreground">usado na avaliação e na maturidade</p>
      </div>
    </div>
  );
}

function ModelosValendo() {
  const modelos = useModelosCompostos();
  return (
    <Consulta consulta={modelos}>
      {(lista) =>
        lista.length === 0 ? (
          <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
            <p className="text-lg font-medium">Nenhum modelo valendo ainda</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Aprove a escada de carreira e ao menos um perfil técnico. Os modelos de cada cargo são montados na hora.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">Modelos de cargo que valem hoje</caption>
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th scope="col" className="p-4 font-medium">Degrau</th>
                  <th scope="col" className="p-4 font-medium">Perfil técnico</th>
                  <th scope="col" className="p-4 font-medium">Competências</th>
                  <th scope="col" className="p-4 font-medium">Origem</th>
                  <th scope="col" className="p-4"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {lista.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="p-4 font-medium">{m.cargo.nome}</td>
                    <td className="p-4">{m.perfil ?? <span className="text-muted-foreground">Só a base comum</span>}</td>
                    <td className="p-4">{m.total}</td>
                    <td className="p-4">
                      {m.composto ? (
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">Escada + perfil · versão {m.versao}</span>
                          <SeloDoModelo modelo={m.modelo_ia} />
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Modelo antigo, por cargo · versão {m.versao}</span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <Button asChild variant="ghost" size="sm" className="gap-1.5">
                        <Link to={`/rh/modelos/${m.id}`}>
                          <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          Ver
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    </Consulta>
  );
}

export default function RhCargos() {
  const escadas = useEscadas();
  const perfis = usePerfis();
  const compostos = useModelosCompostos();
  const [aba, setAba] = useState("escada");

  const escada = escadas.data?.rascunho ?? escadas.data?.aprovada;
  const resumoEscada = !escada
    ? "a gerar"
    : `${escadas.data?.aprovada ? "aprovada" : "rascunho"} · ${escada.degraus.length} degraus`;
  const perfisAprovados = (perfis.data ?? []).filter((p) => p.status === "aprovado").length;

  return (
    <JornadaRh passo="modelos">
      <header className="mb-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-marca-noite text-marca-cobre">
              <Layers className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-titulo text-2xl text-marca-azul">Modelos de cargo</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                O modelo de cada cargo é a soma de duas camadas: o degrau da escada de carreira, com o peso de cada
                comportamento, e o perfil técnico da categoria. A IA gera as duas com fontes; os cargos que você já
                cadastrou têm prioridade.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/rh/conferencia">
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Cadastrar cargos da empresa
            </Link>
          </Button>
        </div>
        <Composicao />
      </header>

      <Tabs value={aba} onValueChange={setAba}>
        <TabsList className="grid h-auto w-full grid-cols-1 gap-4 bg-transparent p-0 md:grid-cols-3">
          <CartaoDaAba
            valor="escada"
            icone={Rows3}
            titulo="1. Escada de carreira"
            resumo={resumoEscada}
            descricao="Degraus e peso de cada comportamento em cada degrau."
          />
          <CartaoDaAba
            valor="perfis"
            icone={Shapes}
            titulo="2. Perfis técnicos"
            resumo={`${perfisAprovados} aprovado(s)`}
            descricao="Competências técnicas de cada categoria, com peso e rubrica."
          />
          <CartaoDaAba
            valor="valendo"
            icone={BadgeCheck}
            titulo="3. Modelos valendo"
            resumo={`${compostos.data?.length ?? 0} modelo(s)`}
            descricao="Montados sozinhos quando você aprova uma camada."
          />
        </TabsList>

        <TabsContent value="escada" className="mt-10">
          <EscadaDeCarreira />
        </TabsContent>
        <TabsContent value="perfis" className="mt-10">
          <PerfisTecnicos />
        </TabsContent>
        <TabsContent value="valendo" className="mt-10">
          <ModelosValendo />
        </TabsContent>
      </Tabs>

      <p className="mt-10 flex items-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        Toda geração usa o módulo único de IA e grava só o registro de uso (modelo e tokens), sem conteúdo.
      </p>
    </JornadaRh>
  );
}
