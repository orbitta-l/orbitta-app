// Camada 2 do modelo de cargo (ADR 0009): um perfil técnico por categoria
// (ex.: Desenvolvimento Web), com as competências técnicas, o peso de cada uma
// e a rubrica. Um perfil comum (ex.: Engenharia de Software) entra em todos os
// cargos. A IA gera a partir do catálogo, da SFIA, da CBO e dos documentos.

import { useMemo, useState } from "react";
import { BadgeCheck, ChevronRight, FilePlus2, Layers, Pencil, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Carregando, Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { useAcoesPerfil, useFontesDaGeracao, useHierarquia, usePerfil, usePerfis } from "../hooks";
import { NIVEIS, type EtapaPerfil, type PerfilDetalhado, type PerfilResumo } from "../api";
import { FluxoDeFontes, SeloDoModelo, type EtapaVisivel, type FaseGeracao } from "./FluxoDeFontes";
import { FontesLista } from "./FontesLista";
import { RubricaM, ROTULO_PESO, SeletorDePeso } from "./Rubrica";

interface LinhaCategoria {
  nome: string;
  aprovado: PerfilResumo | undefined;
  rascunho: PerfilResumo | undefined;
}

/** Categorias técnicas da empresa e do catálogo base, com o perfil de cada uma. */
function useCategoriasTecnicas(perfis: PerfilResumo[]) {
  const hierarquia = useHierarquia();
  return useMemo(() => {
    const nomes = new Set<string>();
    for (const c of hierarquia.data?.daEmpresa ?? []) if (c.tipo === "tecnica") nomes.add(c.nome);
    for (const b of hierarquia.data?.base ?? []) if (b.tipo === "tecnica") nomes.add(b.categoria);
    for (const p of perfis) nomes.add(p.categoria);
    return [...nomes]
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((nome): LinhaCategoria => ({
        nome,
        aprovado: perfis.find((p) => p.categoria === nome && p.status === "aprovado"),
        rascunho: perfis.find((p) => p.categoria === nome && p.status === "rascunho"),
      }));
  }, [hierarquia.data, perfis]);
}

function ItemDoPerfil({ item, editavel, perfilId }: { item: PerfilDetalhado["perfil_competencias"][number]; editavel: boolean; perfilId: string }) {
  const acoes = useAcoesPerfil(perfilId);
  const avisar = useAvisoDeErro();
  return (
    <AccordionItem value={item.id}>
      <div className="flex flex-wrap items-center gap-3 py-2">
        <AccordionTrigger className="min-w-0 flex-1 py-2 text-left text-sm hover:no-underline">
          <span className="min-w-0">
            <span className="font-medium">{item.competencias.nome}</span>
            <span className="ml-2 text-xs font-normal text-muted-foreground">{item.competencias.especializacoes?.nome}</span>
          </span>
        </AccordionTrigger>
        <span className="text-xs text-muted-foreground">{ROTULO_PESO[item.peso]}</span>
        <SeletorDePeso
          valor={item.peso}
          desabilitado={!editavel || acoes.mudarItem.isPending}
          aoMudar={(peso) => acoes.mudarItem.mutate({ id: item.id, mudanca: { peso } }, { onError: (e) => avisar("Não foi possível mudar o peso", e) })}
        />
        {editavel && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            aria-label={`Remover ${item.competencias.nome}`}
            onClick={() => acoes.removerItem.mutate(item.id, { onError: (e) => avisar("Não foi possível remover", e) })}
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Button>
        )}
      </div>
      <AccordionContent className="space-y-4">
        {item.competencias.descricao && <p className="text-sm text-muted-foreground">{item.competencias.descricao}</p>}
        {item.justificativa_peso && <p className="text-sm">Peso: {item.justificativa_peso}</p>}
        <div>
          <p className="mb-1 text-xs font-medium">De onde saiu</p>
          <FontesLista fontes={item.fontes} />
        </div>
        <RubricaM
          rubrica={item.rubrica}
          editavel={editavel}
          aoSalvar={(rubrica) => acoes.mudarItem.mutate({ id: item.id, mudanca: { rubrica } }, { onError: (e) => avisar("Não foi possível salvar a rubrica", e) })}
        />
      </AccordionContent>
    </AccordionItem>
  );
}

function DetalheDoPerfil({
  perfilId,
  valendo,
  gerando,
  escreverRubricas,
}: {
  perfilId: string;
  valendo: PerfilResumo | undefined;
  gerando: boolean;
  escreverRubricas: () => void;
}) {
  const perfil = usePerfil(perfilId);
  const acoes = useAcoesPerfil(perfilId);
  const avisar = useAvisoDeErro();
  const { toast } = useToast();

  return (
    <Consulta consulta={perfil}>
      {(p) => {
        const editavel = p.status === "rascunho";
        const semRubrica = p.perfil_competencias.filter((i) => NIVEIS.some((n) => !(i.rubrica[n] ?? "").trim())).length;
        return (
          <div className="space-y-5 rounded-2xl border bg-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <h3 className="font-subtitulo text-xl">{p.categorias.nome}</h3>
                <p className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium",
                      editavel ? "bg-marca-cobre/25 text-marca-preto" : "bg-primary text-primary-foreground",
                    )}
                  >
                    {editavel ? "Rascunho" : "Aprovado"} · versão {p.versao}
                  </span>
                  <SeloDoModelo modelo={p.modelo_ia} />
                </p>
                {p.resumo && <p className="max-w-3xl text-sm text-muted-foreground">{p.resumo}</p>}
                {editavel && valendo && valendo.id !== p.id && (
                  <p className="text-xs text-muted-foreground">A versão {valendo.versao} continua valendo até você aprovar esta.</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-3">
                <div className="flex items-center gap-2">
                  <Switch
                    id={`comum-${p.id}`}
                    checked={p.comum}
                    disabled={!editavel || acoes.marcarComum.isPending}
                    onCheckedChange={(comum) => acoes.marcarComum.mutate({ id: p.id, comum })}
                  />
                  <Label htmlFor={`comum-${p.id}`} className="text-sm">
                    Base comum a todos os cargos
                  </Label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {editavel ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-2 text-muted-foreground"
                        onClick={() => acoes.descartar.mutate(p.id, { onError: (e) => avisar("Não foi possível descartar", e) })}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        Descartar
                      </Button>
                      <Button
                        className="gap-2"
                        disabled={acoes.aprovar.isPending}
                        onClick={() =>
                          acoes.aprovar.mutate(p.id, {
                            onSuccess: (compostos) =>
                              toast({
                                title: "Perfil aprovado",
                                description: compostos
                                  ? `${compostos} modelo(s) de cargo atualizado(s).`
                                  : "Os modelos de cargo são montados quando a escada de carreira também estiver aprovada.",
                              }),
                            onError: (e) => avisar("Ainda não dá para aprovar", e),
                          })
                        }
                      >
                        <BadgeCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        Aprovar perfil
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      className="gap-2"
                      disabled={acoes.novaVersao.isPending}
                      onClick={() => acoes.novaVersao.mutate(p.id, { onError: (e) => avisar("Não foi possível abrir a nova versão", e) })}
                    >
                      <FilePlus2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Editar em nova versão
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {editavel && semRubrica > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-marca-cobre p-4">
                <p className="text-sm">
                  {semRubrica} competência(s) ainda sem rubrica completa. A IA escreve os quatro níveis; você revisa depois.
                </p>
                <Button variant="destaque" size="sm" className="gap-2" disabled={gerando} onClick={escreverRubricas}>
                  <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  {gerando ? "Escrevendo..." : "Escrever rubricas com IA"}
                </Button>
              </div>
            )}

            <Accordion type="multiple" className="divide-y border-t">
              {p.perfil_competencias.map((item) => (
                <ItemDoPerfil key={item.id} item={item} editavel={editavel} perfilId={p.id} />
              ))}
            </Accordion>
          </div>
        );
      }}
    </Consulta>
  );
}

export function PerfisTecnicos() {
  const perfis = usePerfis();
  const categorias = useCategoriasTecnicas(perfis.data ?? []);
  const acoes = useAcoesPerfil();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();

  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [gerandoPara, setGerandoPara] = useState<string | null>(null);
  const [fase, setFase] = useState<FaseGeracao>("parado");
  const [etapaAtual, setEtapaAtual] = useState<EtapaPerfil | null>(null);
  const [comecouEm, setComecouEm] = useState<EtapaPerfil>("competencias");
  const [modeloUsado, setModeloUsado] = useState<string | null>(null);
  const fontes = useFontesDaGeracao("perfil", gerandoPara ?? "", !!gerandoPara);

  const linha = categorias.find((c) => c.nome === selecionada);
  const perfilAberto = linha?.rascunho ?? linha?.aprovado;

  /** Sem perfilId, gera do zero; com perfilId, só escreve as rubricas que faltam. */
  const gerar = (categoria: string, comum: boolean, perfilId?: string) => {
    setGerandoPara(categoria);
    setSelecionada(categoria);
    setModeloUsado(null);
    setComecouEm(perfilId ? "rubricas" : "competencias");
    setFase("gerando");
    acoes.gerar.mutate(
      { dados: { categoria, comum, perfilId }, aoComecarEtapa: setEtapaAtual },
      {
        onSuccess: (r) => {
          setModeloUsado(r.modelo);
          setFase("pronto");
          setEtapaAtual(null);
          if (r.avisos.length) toast({ title: "Perfil gerado com avisos", description: r.avisos.join(" ") });
        },
        onError: (e) => {
          setFase("parado");
          setEtapaAtual(null);
          avisar("A geração do perfil parou numa etapa", e);
        },
      },
    );
  };

  const ordem: EtapaPerfil[] = ["competencias", "rubricas"];
  const etapas: EtapaVisivel[] = [
    { chave: "competencias", rotulo: "Competências, peso e fonte" },
    { chave: "rubricas", rotulo: "Rubricas M1 a M4" },
  ].map((e) => {
    const i = ordem.indexOf(e.chave as EtapaPerfil);
    let estado: EtapaVisivel["estado"] = "pendente";
    if (fase === "pronto") estado = "feita";
    else if (fase === "gerando" && etapaAtual) {
      const atual = ordem.indexOf(etapaAtual);
      estado = i < atual ? "feita" : i === atual ? "atual" : "pendente";
    } else if (i < ordem.indexOf(comecouEm)) estado = "feita";
    return { ...e, estado };
  });

  if (perfis.isLoading) return <Carregando />;

  return (
    <div className="space-y-8">
      {gerandoPara && (
        <FluxoDeFontes
          titulo={`Perfil técnico: ${gerandoPara}`}
          fontes={fontes.data}
          fase={fase}
          modeloUsado={modeloUsado}
          etapas={etapas}
          acao={
            fase !== "gerando" && (
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 hover:text-white" onClick={() => setGerandoPara(null)}>
                Fechar
              </Button>
            )
          }
        />
      )}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categorias.map((c) => {
          const perfil = c.rascunho ?? c.aprovado;
          const ativa = selecionada === c.nome;
          return (
            <li key={c.nome}>
              <article
                className={cn(
                  "flex h-full flex-col gap-4 rounded-2xl border bg-card p-5 transition-colors",
                  ativa && "border-primary bg-primary/[0.03]",
                )}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-marca-noite text-marca-cobre">
                    <Layers className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-medium leading-tight">{c.nome}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {c.aprovado ? `Aprovado · versão ${c.aprovado.versao} · ${c.aprovado.total} competências` : "Sem perfil aprovado"}
                      {c.rascunho && " · rascunho em revisão"}
                      {perfil?.comum && " · base comum"}
                    </p>
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  {perfil && (
                    <Button size="sm" variant={ativa ? "default" : "outline"} className="gap-1.5" onClick={() => setSelecionada(ativa ? null : c.nome)}>
                      {c.rascunho ? <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> : <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                      {c.rascunho ? "Revisar" : "Ver perfil"}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant={perfil ? "ghost" : "destaque"}
                    className="gap-1.5"
                    disabled={fase === "gerando"}
                    onClick={() => gerar(c.nome, perfil?.comum ?? false)}
                  >
                    {perfil ? <RefreshCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                    {gerandoPara === c.nome && fase === "gerando" ? "Gerando..." : perfil ? "Gerar de novo" : "Gerar com IA"}
                  </Button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      {perfilAberto && (
        <DetalheDoPerfil
          key={perfilAberto.id}
          perfilId={perfilAberto.id}
          valendo={linha?.aprovado}
          gerando={fase === "gerando"}
          escreverRubricas={() => gerar(perfilAberto.categoria, perfilAberto.comum, perfilAberto.id)}
        />
      )}
    </div>
  );
}
