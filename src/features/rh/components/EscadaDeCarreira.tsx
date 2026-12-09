// Camada 1 do modelo de cargo (ADR 0009): a escada de carreira. Mostra os
// degraus (os do RH e os sugeridos pela IA, cada um com a fonte), a grade de
// peso e nível esperado de cada comportamento por degrau e a régua M1 a M4.
// O rascunho é editável; aprovar compõe os modelos de todos os cargos.

import { useState } from "react";
import { BadgeCheck, FilePlus2, Info, Pencil, RefreshCw, Sparkles, Trash2, UserCog } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { useAcoesEscada, useEscadas, useFontesDaGeracao } from "../hooks";
import { ETAPAS_ESCADA, etapaPendente, type Escada, type EtapaEscada, type NivelM, type PesoEscada } from "../api";
import { FluxoDeFontes, SeloDoModelo, type EtapaVisivel, type FaseGeracao } from "./FluxoDeFontes";
import { FontesLista } from "./FontesLista";
import { BarrasDePeso, ROTULO_PESO, RubricaM, SeletorDeNivel, SeletorDePeso } from "./Rubrica";

type Acoes = ReturnType<typeof useAcoesEscada>;

function CabecaDoDegrau({ degrau, editavel, acoes }: { degrau: Escada["degraus"][number]; editavel: boolean; acoes: Acoes }) {
  const daIa = degrau.cargo.criado_por === "ia";
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full flex-col items-start gap-1 rounded-xl border px-3 py-2 text-left outline-none transition-colors",
            "hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-marca-cobre",
            daIa ? "border-dashed border-marca-cobre bg-marca-cobre/[0.06]" : "bg-card",
          )}
        >
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            {daIa ? (
              <Sparkles className="h-3 w-3 text-marca-cobre" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <UserCog className="h-3 w-3 text-primary" strokeWidth={1.5} aria-hidden="true" />
            )}
            {daIa ? "Sugestão da IA" : "Cargo do RH"}
          </span>
          <span className="text-sm font-semibold leading-tight">{degrau.cargo.nome}</span>
          <span className="text-[11px] text-muted-foreground">
            SFIA {degrau.sfia_nivel} · técnico {degrau.nivel_tecnico_esperado}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-3">
        <p className="font-semibold">{degrau.cargo.nome}</p>
        {degrau.cargo.descricao && <p className="text-sm text-muted-foreground">{degrau.cargo.descricao}</p>}
        {degrau.justificativa && <p className="text-sm">{degrau.justificativa}</p>}
        <div>
          <p className="mb-1 text-xs font-medium">Nível técnico esperado</p>
          <SeletorDeNivel
            valor={degrau.nivel_tecnico_esperado}
            desabilitado={!editavel || acoes.mudarDegrau.isPending}
            aoMudar={(nivel) => acoes.mudarDegrau.mutate({ id: degrau.id, mudanca: { nivel_tecnico_esperado: nivel } })}
          />
        </div>
        <div>
          <p className="mb-1 text-xs font-medium">De onde saiu</p>
          <FontesLista fontes={degrau.fontes} />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Celula({
  celula,
  editavel,
  acoes,
  rotulo,
}: {
  celula: Escada["pesos"][number] | undefined;
  editavel: boolean;
  acoes: Acoes;
  rotulo: string;
}) {
  if (!celula) return <span className="text-xs text-muted-foreground">-</span>;
  const conteudo = (
    <span className="flex items-center justify-center gap-2">
      <BarrasDePeso peso={celula.peso} />
      <span className="text-xs font-semibold text-marca-azul">{celula.nivel_esperado}</span>
    </span>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${rotulo}: peso ${celula.peso}, nível ${celula.nivel_esperado}`}
          className={cn(
            "w-full rounded-lg px-2 py-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
            celula.peso >= 4 ? "bg-primary/[0.08]" : "hover:bg-muted/60",
          )}
        >
          {conteudo}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3">
        <p className="text-sm font-semibold">{rotulo}</p>
        <div>
          <p className="mb-1 text-xs font-medium">Peso · {ROTULO_PESO[celula.peso]}</p>
          <SeletorDePeso
            valor={celula.peso}
            desabilitado={!editavel || acoes.mudarCelula.isPending}
            aoMudar={(peso: PesoEscada) => acoes.mudarCelula.mutate({ id: celula.id, mudanca: { peso } })}
          />
        </div>
        <div>
          <p className="mb-1 text-xs font-medium">Nível esperado no degrau</p>
          <SeletorDeNivel
            valor={celula.nivel_esperado}
            desabilitado={!editavel || acoes.mudarCelula.isPending}
            aoMudar={(nivel: NivelM) => acoes.mudarCelula.mutate({ id: celula.id, mudanca: { nivel_esperado: nivel } })}
          />
        </div>
        {celula.justificativa && <p className="text-xs text-muted-foreground">{celula.justificativa}</p>}
        {!editavel && <p className="text-xs text-muted-foreground">Abra uma nova versão para editar.</p>}
      </PopoverContent>
    </Popover>
  );
}

function Grade({ escada, editavel, acoes }: { escada: Escada; editavel: boolean; acoes: Acoes }) {
  const celula = (cargoId: string, competenciaId: string) =>
    escada.pesos.find((p) => p.cargo_id === cargoId && p.competencia_id === competenciaId);
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <caption className="sr-only">Peso e nível esperado de cada comportamento em cada degrau</caption>
        <thead>
          <tr>
            <th scope="col" className="w-56 p-3 text-left align-bottom text-xs font-medium text-muted-foreground">
              Comportamento SFIA
            </th>
            {escada.degraus.map((d) => (
              <th key={d.id} scope="col" className="min-w-[128px] p-2 align-bottom font-normal">
                <CabecaDoDegrau degrau={d} editavel={editavel} acoes={acoes} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {escada.comportamentos.map((c) => (
            <tr key={c.id} className="border-t">
              <th scope="row" className="p-3 text-left font-medium">
                {c.nome}
                {c.codigo_sfia && <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">{c.codigo_sfia}</span>}
              </th>
              {escada.degraus.map((d) => (
                <td key={d.id} className="p-1 text-center">
                  <Celula celula={celula(d.cargo_id, c.competencia_id)} editavel={editavel} acoes={acoes} rotulo={`${c.nome} em ${d.cargo.nome}`} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Regua({ escada, editavel, acoes }: { escada: Escada; editavel: boolean; acoes: Acoes }) {
  return (
    <Accordion type="single" collapsible className="rounded-2xl border bg-card px-5">
      {escada.comportamentos.map((c) => (
        <AccordionItem key={c.id} value={c.id}>
          <AccordionTrigger className="text-sm">
            <span>
              {c.nome}
              <span className="ml-2 text-xs font-normal text-muted-foreground">fonte: SFIA {c.codigo_sfia}</span>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <RubricaM
              key={`${c.id}-${escada.versao}`}
              rubrica={c.rubrica}
              editavel={editavel}
              aoSalvar={(rubrica) => acoes.salvarRegua.mutate({ id: c.id, rubrica })}
            />
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

function Legenda() {
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <Info className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        Clique num degrau ou numa célula para ver a fonte e editar.
      </span>
      {([1, 2, 3, 4] as PesoEscada[]).map((p) => (
        <span key={p} className="flex items-center gap-1.5">
          <BarrasDePeso peso={p} /> {p} {ROTULO_PESO[p]}
        </span>
      ))}
      <span>M1 a M4: nível esperado no degrau</span>
    </p>
  );
}

function VisaoDaEscada({ escada, acoes, valendo }: { escada: Escada; acoes: Acoes; valendo: Escada | null }) {
  const { toast } = useToast();
  const avisar = useAvisoDeErro();
  const editavel = escada.status === "rascunho";
  const sugeridos = escada.degraus.filter((d) => d.cargo.criado_por === "ia").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                editavel ? "bg-marca-cobre/25 text-marca-preto" : "bg-primary text-primary-foreground",
              )}
            >
              {editavel ? <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" /> : <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />}
              {editavel ? "Rascunho" : "Aprovada"} · versão {escada.versao}
            </span>
            {escada.gerado_por_ia && <SeloDoModelo modelo={escada.modelo_ia} />}
            <span className="text-xs text-muted-foreground">
              {escada.degraus.length} degraus{sugeridos ? `, ${sugeridos} sugerido(s) pela IA` : ""} · {escada.comportamentos.length} comportamentos
            </span>
          </p>
          {escada.resumo && <p className="max-w-3xl text-sm text-muted-foreground">{escada.resumo}</p>}
          {editavel && valendo && (
            <p className="text-xs text-muted-foreground">A versão {valendo.versao} continua valendo até você aprovar esta.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {editavel ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-muted-foreground"
                disabled={acoes.descartar.isPending}
                onClick={() => acoes.descartar.mutate(escada.id, { onError: (e) => avisar("Não foi possível descartar", e) })}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Descartar rascunho
              </Button>
              <Button
                className="gap-2"
                disabled={acoes.aprovar.isPending}
                onClick={() =>
                  acoes.aprovar.mutate(escada.id, {
                    onSuccess: (compostos) =>
                      toast({ title: "Escada aprovada", description: `${compostos} modelo(s) de cargo atualizado(s).` }),
                    onError: (e) => avisar("Ainda não dá para aprovar", e),
                  })
                }
              >
                <BadgeCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Aprovar escada
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              className="gap-2"
              disabled={acoes.novaVersao.isPending}
              onClick={() => acoes.novaVersao.mutate(escada.id, { onError: (e) => avisar("Não foi possível abrir a nova versão", e) })}
            >
              <FilePlus2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Editar em nova versão
            </Button>
          )}
        </div>
      </div>

      <Legenda />
      <Grade escada={escada} editavel={editavel} acoes={acoes} />

      <section className="space-y-3">
        <div>
          <h3 className="font-subtitulo text-lg">Régua dos comportamentos</h3>
          <p className="text-sm text-muted-foreground">
            Uma régua só para a escada inteira: o degrau muda o nível esperado, não o texto de cada nível.
          </p>
        </div>
        <Regua escada={escada} editavel={editavel} acoes={acoes} />
      </section>
    </div>
  );
}

export function EscadaDeCarreira() {
  const escadas = useEscadas();
  const acoes = useAcoesEscada();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();
  const [fase, setFase] = useState<FaseGeracao>("parado");
  const [etapaAtual, setEtapaAtual] = useState<EtapaEscada | null>(null);
  const [modeloUsado, setModeloUsado] = useState<string | null>(null);
  const [mostrarFluxo, setMostrarFluxo] = useState(false);
  const fontes = useFontesDaGeracao("escada", "", mostrarFluxo || fase !== "parado");

  const gerar = (inicio: EtapaEscada) => {
    setMostrarFluxo(true);
    setFase("gerando");
    acoes.gerar.mutate(
      { inicio, aoComecarEtapa: setEtapaAtual },
      {
        onSuccess: (r) => {
          setModeloUsado(r.modelo || null);
          setFase("pronto");
          setEtapaAtual(null);
          const partes = [
            r.degraus_sugeridos.length ? `Degraus sugeridos: ${r.degraus_sugeridos.join(", ")}.` : "",
            ...r.avisos,
          ].filter(Boolean);
          if (partes.length) toast({ title: "Escada gerada", description: partes.join(" ") });
        },
        onError: (e) => {
          setFase("parado");
          setEtapaAtual(null);
          avisar("A geração parou numa etapa", e);
        },
      },
    );
  };

  return (
    <Consulta consulta={escadas}>
      {({ aprovada, rascunho }) => {
        const vazia = !aprovada && !rascunho;
        const pendente = rascunho ? etapaPendente(rascunho) : null;
        const ordem = ETAPAS_ESCADA.map((e) => e.etapa);
        const etapas: EtapaVisivel[] = ETAPAS_ESCADA.map(({ etapa, rotulo }) => {
          const i = ordem.indexOf(etapa);
          let estado: EtapaVisivel["estado"] = "pendente";
          if (fase === "gerando" && etapaAtual) {
            const atual = ordem.indexOf(etapaAtual);
            estado = i < atual ? "feita" : i === atual ? "atual" : "pendente";
          } else if (fase === "pronto" || (rascunho && !pendente)) {
            estado = "feita";
          } else if (pendente) {
            estado = i < ordem.indexOf(pendente) ? "feita" : "pendente";
          }
          return { chave: etapa, rotulo, estado };
        });

        const botaoGerar = (
          <div className="flex flex-wrap gap-2">
            {pendente && fase !== "gerando" && (
              <Button variant="destaque" className="gap-2" onClick={() => gerar(pendente)}>
                <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Continuar: {ETAPAS_ESCADA.find((e) => e.etapa === pendente)!.rotulo.toLowerCase()}
              </Button>
            )}
            <Button
              variant={pendente ? "ghost" : "destaque"}
              className={cn("gap-2", pendente && "text-white hover:bg-white/10 hover:text-white")}
              disabled={fase === "gerando"}
              onClick={() => gerar("degraus")}
            >
              {vazia ? <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> : <RefreshCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
              {fase === "gerando" ? "Gerando..." : vazia ? "Gerar escada com IA" : "Gerar do zero"}
            </Button>
          </div>
        );
        return (
          <div className="space-y-8">
            {(vazia || mostrarFluxo || pendente) ? (
              <FluxoDeFontes
                titulo={vazia ? "Gerar a escada de carreira" : pendente && fase !== "gerando" ? "A geração parou no meio" : "Geração da escada"}
                fontes={fontes.data}
                fase={fase}
                modeloUsado={modeloUsado}
                acao={botaoGerar}
                etapas={etapas}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed p-4">
                <p className="text-sm text-muted-foreground">
                  Gerar de novo substitui o rascunho atual. A versão aprovada continua valendo até você aprovar outra.
                </p>
                <Button variant="outline" size="sm" className="gap-2" onClick={() => setMostrarFluxo(true)}>
                  <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Ver fontes e gerar
                </Button>
              </div>
            )}
            {(rascunho ?? aprovada) && <VisaoDaEscada escada={(rascunho ?? aprovada)!} valendo={aprovada} acoes={acoes} />}
          </div>
        );
      }}
    </Consulta>
  );
}
