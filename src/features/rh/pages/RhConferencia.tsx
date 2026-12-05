// Passo 2 do RH (RI02 e RI03): a plataforma lê os documentos e propõe missão,
// valores e cargos reais, cada um com o trecho de origem. O RH confirma,
// corrige ou acrescenta à mão. Nada é gravado sem a confirmação.

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Plus, ScanText, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoPagina, Carregando } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { FontesLista } from "../components/FontesLista";
import { SeletorCbo } from "../components/SeletorCbo";
import { useCargos, useConfirmarConferencia, useEmpresa, useLerDocumentos, useReferencias } from "../hooks";
import type { Fonte, ResultadoLeitura } from "../api";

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

export default function RhConferencia() {
  const { empresa: empresaSessao } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const empresa = useEmpresa();
  const cargosExistentes = useCargos();
  const cbo = useReferencias("cbo");
  const ler = useLerDocumentos();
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

  const atualizar = (chave: string, mudanca: Partial<LinhaCargo>) =>
    setLinhas((atuais) => atuais.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)));

  const confirmarTudo = () => {
    const escolhidas = linhas.filter((l) => l.incluir);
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

  if (empresa.isLoading || cargosExistentes.isLoading) return <Carregando />;

  return (
    <div className="mx-auto max-w-5xl p-6">
      <CabecalhoPagina
        titulo="Conferência"
        descricao="A leitura propõe missão, valores e os cargos que aparecem nos documentos, com o trecho de onde cada um saiu. Confirme, corrija ou acrescente."
        acoes={
          <Button onClick={lerDocumentos} disabled={ler.isPending} className="gap-2">
            <ScanText className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {ler.isPending ? "Lendo os documentos (até 2 minutos)..." : "Ler documentos"}
          </Button>
        }
      />

      {leitura && (leitura.avisos.length > 0 || leitura.extraidos.some((d) => d.erro)) && (
        <Alert className="mb-6">
          <AlertTriangle className="h-4 w-4" strokeWidth={1.5} />
          <AlertTitle>Pontos para revisar</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 text-sm">
              {leitura.extraidos.filter((d) => d.erro).map((d) => <li key={d.titulo}>{d.titulo}: {d.erro}</li>)}
              {leitura.avisos.map((aviso) => <li key={aviso}>{aviso}</li>)}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <section className="mb-8 grid gap-4 md:grid-cols-2">
        <Card className="space-y-2 p-5">
          <Label htmlFor="missao">Missão</Label>
          <Textarea id="missao" rows={4} value={missao} onChange={(e) => setMissao(e.target.value)} />
          <FontesLista fontes={fontesMissao} />
        </Card>
        <Card className="space-y-2 p-5">
          <Label htmlFor="valores">Valores</Label>
          <Textarea id="valores" rows={4} value={valores} onChange={(e) => setValores(e.target.value)} />
          <FontesLista fontes={fontesValores} />
        </Card>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-medium">Cargos encontrados</h2>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => setLinhas((l) => [...l, novaLinha(l.length + 1)])}>
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Adicionar cargo à mão
          </Button>
        </div>

        {linhas.length === 0 && (
          <Card className="p-6 text-center text-sm text-muted-foreground">
            {ler.isSuccess ? "Nenhum cargo novo nos documentos." : "Clique em \"Ler documentos\" para ver a proposta, ou acrescente cargos à mão."}
          </Card>
        )}

        <ul className="space-y-3">
          {linhas.map((linha) => (
            <li key={linha.chave}>
              <Card className={`grid gap-3 p-4 md:grid-cols-12 ${linha.incluir ? "" : "opacity-60"}`}>
                <div className="flex items-start gap-2 md:col-span-4">
                  <Checkbox
                    id={`incluir-${linha.chave}`}
                    checked={linha.incluir}
                    onCheckedChange={(v) => atualizar(linha.chave, { incluir: v === true })}
                    aria-label="Incluir este cargo"
                    className="mt-7"
                  />
                  <div className="flex-1 space-y-1">
                    <Label htmlFor={`nome-${linha.chave}`}>Cargo</Label>
                    <Input id={`nome-${linha.chave}`} value={linha.nome} onChange={(e) => atualizar(linha.chave, { nome: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <Label htmlFor={`nivel-${linha.chave}`}>Nível na carreira</Label>
                  <Input
                    id={`nivel-${linha.chave}`}
                    type="number"
                    min={1}
                    value={linha.nivel_ordem}
                    onChange={(e) => atualizar(linha.chave, { nivel_ordem: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <Label htmlFor={`area-${linha.chave}`}>Área</Label>
                  <Input id={`area-${linha.chave}`} value={linha.area} onChange={(e) => atualizar(linha.chave, { area: e.target.value })} />
                </div>
                <div className="space-y-1 md:col-span-4">
                  <Label>Ocupação CBO</Label>
                  <SeletorCbo valor={linha.cbo_id} aoMudar={(id) => atualizar(linha.chave, { cbo_id: id })} />
                </div>
                <div className="space-y-2 md:col-span-11">
                  <FontesLista fontes={linha.origem} />
                </div>
                {linha.origem.length === 0 && (
                  <div className="flex justify-end md:col-span-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remover cargo"
                      onClick={() => setLinhas((l) => l.filter((x) => x.chave !== linha.chave))}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>

        {(cargosExistentes.data?.length ?? 0) > 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            Já confirmados: {cargosExistentes.data!.map((c) => c.nome).join(", ")}.
          </p>
        )}
      </section>

      <div className="mt-8 flex justify-end">
        <Button onClick={confirmarTudo} disabled={confirmar.isPending}>
          {confirmar.isPending ? "Salvando..." : "Confirmar conferência"}
        </Button>
      </div>
    </div>
  );
}
