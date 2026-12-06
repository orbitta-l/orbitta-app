// Passo 2 do RH (RI02 e RI03): a plataforma lê os documentos e propõe missão,
// valores e cargos reais, cada um com o trecho de origem. O RH confirma,
// corrige ou acrescenta à mão; sem descrição de cargos, parte da trilha padrão.
// Nada é gravado sem a confirmação.

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, PenLine, Plus, Route, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Carregando } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { FontesLista } from "../components/FontesLista";
import { JornadaRh } from "../components/JornadaRh";
import { NoTrilha } from "../components/NoTrilha";
import { SeletorCbo } from "../components/SeletorCbo";
import { useCargos, useConfirmarConferencia, useDocumentos, useEmpresa, useLerDocumentos, useReferencias } from "../hooks";
import { PainelLeitura } from "../components/PainelLeitura";
import { BarraDeAcoes } from "@/shared/ui/BarraDeAcoes";
import type { Fonte, ResultadoLeitura } from "../api";
import { TRILHA_PADRAO_TECNOLOGIA } from "../trilhaPadrao";

interface LinhaCargo {
  chave: string;
  incluir: boolean;
  nome: string;
  nivel_ordem: number;
  area: string;
  cbo_id: string | null;
  descricao: string;
  origem: Fonte[];
}

const novaLinha = (ordem: number): LinhaCargo => ({
  chave: crypto.randomUUID(),
  incluir: true,
  nome: "",
  nivel_ordem: ordem,
  area: "",
  cbo_id: null,
  descricao: "",
  origem: [],
});

function TituloSecao({ numero, titulo, descricao, acoes }: { numero: number; titulo: string; descricao: string; acoes?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 font-subtitulo text-lg">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{numero}</span>
          {titulo}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}

function CampoTexto({ id, rotulo, valor, aoMudar, fontes, proposto }: {
  id: string;
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
  fontes: Fonte[];
  proposto: boolean;
}) {
  return (
    <Card className="space-y-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-base font-medium">{rotulo}</Label>
        {proposto && (
          <span className="flex items-center gap-1 text-xs text-primary">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            Proposto pela leitura
          </span>
        )}
      </div>
      <Textarea id={id} rows={5} value={valor} onChange={(e) => aoMudar(e.target.value)} placeholder={`Escreva ${rotulo.toLowerCase()} da empresa`} />
      {fontes.length > 0 && <FontesLista fontes={fontes} />}
    </Card>
  );
}

export default function RhConferencia() {
  const { empresa: empresaSessao } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const empresa = useEmpresa();
  const cargosExistentes = useCargos();
  const cbo = useReferencias("cbo");
  const ler = useLerDocumentos();
  const documentos = useDocumentos();
  const confirmar = useConfirmarConferencia();

  const [missao, setMissao] = useState("");
  const [valores, setValores] = useState("");
  const [fontesMissao, setFontesMissao] = useState<Fonte[]>([]);
  const [fontesValores, setFontesValores] = useState<Fonte[]>([]);
  const [linhas, setLinhas] = useState<LinhaCargo[]>([]);
  const [leitura, setLeitura] = useState<ResultadoLeitura | null>(null);

  useEffect(() => {
    if (!empresa.data) return;
    setMissao((atual) => atual || empresa.data.missao || "");
    setValores((atual) => atual || empresa.data.valores || "");
  }, [empresa.data]);

  const nomesExistentes = useMemo(
    () => new Set((cargosExistentes.data ?? []).map((c) => c.nome.toLowerCase())),
    [cargosExistentes.data],
  );
  const cboPorCodigo = useMemo(() => new Map((cbo.data ?? []).map((r) => [r.codigo, r.id])), [cbo.data]);

  const lerDocumentos = () =>
    ler.mutate(undefined, {
      onSuccess: (resultado) => {
        setLeitura(resultado);
        const proposta = resultado.proposta;
        if (!proposta) return;
        if (proposta.missao) {
          setMissao(proposta.missao.texto);
          setFontesMissao(proposta.missao.fontes);
        }
        if (proposta.valores) {
          setValores(proposta.valores.texto);
          setFontesValores(proposta.valores.fontes);
        }
        setLinhas(
          proposta.cargos
            .filter((c) => !nomesExistentes.has(c.nome.toLowerCase()))
            .map((c) => ({
              chave: crypto.randomUUID(),
              incluir: true,
              nome: c.nome,
              nivel_ordem: c.nivel_ordem,
              area: c.area ?? "",
              cbo_id: c.cbo_codigo ? cboPorCodigo.get(c.cbo_codigo) ?? null : null,
              descricao: c.descricao,
              origem: c.fontes,
            })),
        );
      },
      onError: (erro) => toast({ variant: "destructive", title: "Não foi possível ler os documentos", description: mensagemDeErro(erro) }),
    });

  // Para empresas sem descrição de cargos: uma trilha comum de tecnologia, editável.
  const usarTrilhaPadrao = () =>
    setLinhas((atuais) => {
      const jaListados = new Set([...nomesExistentes, ...atuais.map((l) => l.nome.toLowerCase())]);
      const novos = TRILHA_PADRAO_TECNOLOGIA.filter((c) => !jaListados.has(c.nome.toLowerCase())).map((c) => ({
        chave: crypto.randomUUID(),
        incluir: true,
        nome: c.nome,
        nivel_ordem: c.nivel_ordem,
        area: c.area,
        cbo_id: cboPorCodigo.get(c.cbo_codigo) ?? null,
        descricao: c.descricao,
        origem: [],
      }));
      return [...atuais, ...novos];
    });

  const adicionarManual = () =>
    setLinhas((l) => [...l, novaLinha(Math.max(0, ...l.map((x) => x.nivel_ordem)) + 1)]);

  const atualizar = (chave: string, mudanca: Partial<LinhaCargo>) =>
    setLinhas((atuais) => atuais.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)));

  const escolhidas = linhas.filter((l) => l.incluir);
  const semCbo = escolhidas.filter((l) => !l.cbo_id).length;
  const linhasOrdenadas = [...linhas].sort((a, b) => a.nivel_ordem - b.nivel_ordem);
  const temMissao = !!missao.trim() || !!valores.trim();

  const confirmarTudo = () => {
    const invalida = escolhidas.find((l) => !l.nome.trim() || !(l.nivel_ordem >= 1));
    if (invalida) {
      toast({ variant: "destructive", title: "Revise os cargos", description: "Todo cargo precisa de nome e de um nível a partir de 1." });
      return;
    }
    confirmar.mutate(
      {
        empresaId: empresaSessao?.id ?? "",
        missao: missao.trim(),
        valores: valores.trim(),
        cargos: escolhidas.map((l) => ({
          nome: l.nome,
          nivel_ordem: l.nivel_ordem,
          area: l.area || null,
          cbo_id: l.cbo_id,
          descricao: l.descricao,
          origem: l.origem,
        })),
      },
      {
        onSuccess: () => {
          toast({ title: "Conferência salva", description: "Agora monte os modelos de cada cargo." });
          navigate("/rh/cargos");
        },
        onError: (erro) => toast({ variant: "destructive", title: "Não foi possível salvar", description: mensagemDeErro(erro) }),
      },
    );
  };

  const problemas = leitura ? [...leitura.extraidos.filter((d) => d.erro).map((d) => `${d.titulo}: ${d.erro}`), ...leitura.avisos] : [];

  const checklist = [
    { rotulo: "Missão", feito: !!missao.trim() },
    { rotulo: "Valores", feito: !!valores.trim() },
    { rotulo: `${escolhidas.length} cargo(s) selecionado(s)`, feito: escolhidas.length > 0 },
    { rotulo: semCbo > 0 ? `${semCbo} cargo(s) sem ocupação CBO` : "Todos com ocupação CBO", feito: escolhidas.length > 0 && semCbo === 0 },
  ];

  return (
    <JornadaRh passo="conferencia">
      {empresa.isLoading || cargosExistentes.isLoading ? (
        <Carregando />
      ) : (
        <div className="grid gap-10 lg:grid-cols-[20rem_1fr]">
          {/* Painel lateral fixo: leitura pela IA, o que falta e a confirmação. */}
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="space-y-6 rounded-3xl border bg-muted/30 p-6">
              <div>
                <h1 className="font-titulo text-2xl">Conferência</h1>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Confirme a missão, os valores e os cargos da empresa. Nada é gravado antes de você confirmar.
                </p>
              </div>

              <PainelLeitura
                documentosEnviados={documentos.data?.length ?? 0}
                lendo={ler.isPending}
                leitura={leitura}
                aoLer={lerDocumentos}
              />

              {problemas.length > 0 && (
                <div role="status" className="flex gap-3 rounded-2xl border border-[#B54708]/30 bg-[#FFFAEB] p-4 text-sm text-[#7A2E0E]">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <div>
                    <p className="font-medium">Pontos para revisar</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {problemas.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                  </div>
                </div>
              )}

              <ul className="space-y-2 text-sm" aria-label="O que já está pronto">
                {checklist.map((item) => (
                  <li key={item.rotulo} className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full border",
                        item.feito ? "border-primary bg-primary text-primary-foreground" : "border-border",
                      )}
                      aria-hidden="true"
                    >
                      {item.feito && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </span>
                    <span className={item.feito ? "text-foreground" : "text-muted-foreground"}>{item.rotulo}</span>
                  </li>
                ))}
              </ul>

              {/* No celular a confirmação fica na barra fixa do rodapé, perto do formulário. */}
              <Button
                size="lg"
                className="hidden w-full gap-2 lg:flex"
                onClick={confirmarTudo}
                disabled={confirmar.isPending || (!temMissao && escolhidas.length === 0)}
              >
                <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                {confirmar.isPending ? "Salvando..." : "Confirmar conferência"}
              </Button>
            </div>
          </aside>

          <div className="min-w-0 space-y-14">
          <section aria-labelledby="secao-missao">
            <span id="secao-missao" className="sr-only">Missão e valores</span>
            <TituloSecao
              numero={1}
              titulo="Missão e valores"
              descricao="Os valores sustentam as competências comportamentais de todos os cargos."
            />
            <div className="grid gap-4 md:grid-cols-2">
              <CampoTexto id="missao" rotulo="Missão" valor={missao} aoMudar={setMissao} fontes={fontesMissao} proposto={fontesMissao.length > 0} />
              <CampoTexto id="valores" rotulo="Valores" valor={valores} aoMudar={setValores} fontes={fontesValores} proposto={fontesValores.length > 0} />
            </div>
          </section>

          <section aria-labelledby="secao-cargos">
            <span id="secao-cargos" className="sr-only">Cargos da empresa</span>
            <TituloSecao
              numero={2}
              titulo="Cargos da empresa"
              descricao="Do cargo de entrada ao topo da carreira. A ocupação CBO de cada cargo é a base técnica do modelo."
              acoes={
                linhas.length > 0 && (
                  <>
                    <Button variant="outline" size="sm" className="gap-2" disabled={cbo.isLoading} onClick={usarTrilhaPadrao}>
                      <Route className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Trilha padrão
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2" onClick={adicionarManual}>
                      <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Adicionar cargo
                    </Button>
                  </>
                )
              }
            />

            {linhas.length === 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <button
                  type="button"
                  onClick={usarTrilhaPadrao}
                  disabled={cbo.isLoading}
                  className="rounded-xl border p-6 text-left transition-colors hover:border-primary/50 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
                >
                  <Route className="h-6 w-6 text-primary" strokeWidth={1.5} aria-hidden="true" />
                  <p className="mt-3 font-medium">Usar a trilha padrão de tecnologia</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Estagiário, Júnior, Pleno, Sênior e Tech Lead, já com a ocupação CBO. Você ajusta os nomes depois.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={adicionarManual}
                  className="rounded-xl border p-6 text-left transition-colors hover:border-primary/50 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
                >
                  <PenLine className="h-6 w-6 text-primary" strokeWidth={1.5} aria-hidden="true" />
                  <p className="mt-3 font-medium">Cadastrar os cargos da empresa</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Escreva os cargos que já existem, um a um, do nível de entrada ao topo.
                  </p>
                </button>
              </div>
            ) : (
              <ol>
                {linhasOrdenadas.map((linha, indice) => (
                  <NoTrilha key={linha.chave} nivel={linha.nivel_ordem || "?"} ultimo={indice === linhasOrdenadas.length - 1} destaque={linha.incluir}>
                    <Card className={cn("space-y-4 p-4 transition-opacity", !linha.incluir && "opacity-60")}>
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id={`incluir-${linha.chave}`}
                          checked={linha.incluir}
                          onCheckedChange={(v) => atualizar(linha.chave, { incluir: v === true })}
                          aria-label={`Incluir ${linha.nome || "este cargo"}`}
                          className="mt-2.5"
                        />
                        <div className="grid flex-1 gap-3 md:grid-cols-12">
                          <div className="space-y-1 md:col-span-5">
                            <Label htmlFor={`nome-${linha.chave}`} className="text-xs text-muted-foreground">Cargo</Label>
                            <Input
                              id={`nome-${linha.chave}`}
                              value={linha.nome}
                              placeholder="Ex.: Desenvolvedor Júnior"
                              className="font-medium"
                              onChange={(e) => atualizar(linha.chave, { nome: e.target.value })}
                            />
                          </div>
                          <div className="space-y-1 md:col-span-2">
                            <Label htmlFor={`nivel-${linha.chave}`} className="text-xs text-muted-foreground">Nível</Label>
                            <Input
                              id={`nivel-${linha.chave}`}
                              type="number"
                              min={1}
                              value={linha.nivel_ordem}
                              onChange={(e) => atualizar(linha.chave, { nivel_ordem: Number(e.target.value) })}
                            />
                          </div>
                          <div className="space-y-1 md:col-span-5">
                            <Label htmlFor={`area-${linha.chave}`} className="text-xs text-muted-foreground">Área</Label>
                            <Input
                              id={`area-${linha.chave}`}
                              value={linha.area}
                              placeholder="Ex.: Tecnologia"
                              onChange={(e) => atualizar(linha.chave, { area: e.target.value })}
                            />
                          </div>
                          <div className="space-y-1 md:col-span-12">
                            <Label className="text-xs text-muted-foreground">Ocupação CBO</Label>
                            <SeletorCbo valor={linha.cbo_id} aoMudar={(id) => atualizar(linha.chave, { cbo_id: id })} />
                          </div>
                          <div className="space-y-1 md:col-span-12">
                            <Label htmlFor={`descricao-${linha.chave}`} className="text-xs text-muted-foreground">
                              O que a pessoa faz neste cargo (opcional)
                            </Label>
                            <Textarea
                              id={`descricao-${linha.chave}`}
                              rows={2}
                              value={linha.descricao}
                              onChange={(e) => atualizar(linha.chave, { descricao: e.target.value })}
                            />
                          </div>
                        </div>
                        {linha.origem.length === 0 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Remover ${linha.nome || "cargo"}`}
                            onClick={() => setLinhas((l) => l.filter((x) => x.chave !== linha.chave))}
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                        )}
                      </div>
                      {linha.origem.length > 0 && (
                        <div className="border-t pt-3">
                          <FontesLista fontes={linha.origem} />
                        </div>
                      )}
                    </Card>
                  </NoTrilha>
                ))}
              </ol>
            )}

            {(cargosExistentes.data?.length ?? 0) > 0 && (
              <p className="mt-4 text-sm text-muted-foreground">
                Já confirmados: {cargosExistentes.data!.map((c) => c.nome).join(", ")}.{" "}
                <Link to="/rh/cargos" className="font-medium text-primary underline-offset-4 hover:underline">
                  Ver cargos e modelos
                </Link>
              </p>
            )}
          </section>

          <BarraDeAcoes
            className="lg:hidden"
            estado={`${escolhidas.length} cargo(s) selecionado(s)${semCbo > 0 ? ` · ${semCbo} sem CBO` : ""}`}
          >
            <Button className="gap-2" onClick={confirmarTudo} disabled={confirmar.isPending || (!temMissao && escolhidas.length === 0)}>
              <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              {confirmar.isPending ? "Salvando..." : "Confirmar"}
            </Button>
          </BarraDeAcoes>
          </div>
        </div>
      )}
    </JornadaRh>
  );
}
