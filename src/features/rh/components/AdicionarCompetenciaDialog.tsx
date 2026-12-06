// Acrescenta um card ao modelo: uma competência do catálogo da empresa ou uma
// nova, encaixada na hierarquia categoria > especialização > competência e
// marcada como "definida pelo RH".

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCompetencias, useHierarquia } from "../hooks";
import { agruparPorHierarquia } from "../hierarquia";
import { CamposHierarquia, CLASSIFICACAO_VAZIA, classificacaoCompleta } from "./CamposHierarquia";
import type { CompetenciaParaAdicionar } from "../api";

const NOVA = "__nova__";

export function AdicionarCompetenciaDialog({
  jaNoModelo,
  aoAdicionar,
  salvando,
}: {
  jaNoModelo: Set<string>;
  aoAdicionar: (competencia: CompetenciaParaAdicionar, fechar: () => void) => void;
  salvando: boolean;
}) {
  const catalogo = useCompetencias();
  const hierarquia = useHierarquia();
  const [aberto, setAberto] = useState(false);
  const [escolha, setEscolha] = useState<string>("");
  const [classificacao, setClassificacao] = useState(CLASSIFICACAO_VAZIA);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");

  // Catálogo da empresa agrupado por categoria, para o seletor.
  const grupos = useMemo(
    () =>
      agruparPorHierarquia(
        (catalogo.data ?? []).filter((c) => !jaNoModelo.has(c.id)).map((c) => ({ ...c, competencias: c })),
      ),
    [catalogo.data, jaNoModelo],
  );

  // Sugestões do catálogo base para a especialização escolhida.
  const nomesNaEmpresa = new Set((catalogo.data ?? []).map((c) => c.nome.toLowerCase()));
  const sugestoes = (hierarquia.data?.base ?? []).filter(
    (b) =>
      b.categoria.toLowerCase() === classificacao.categoria.trim().toLowerCase() &&
      b.especializacao.toLowerCase() === classificacao.especializacao.trim().toLowerCase() &&
      !nomesNaEmpresa.has(b.competencia.toLowerCase()),
  );

  const nova = escolha === NOVA;
  const valido = escolha && (!nova || (nome.trim() && classificacaoCompleta(classificacao)));

  const limpar = () => {
    setEscolha("");
    setNome("");
    setDescricao("");
    setClassificacao(CLASSIFICACAO_VAZIA);
  };

  const confirmar = () => {
    const competencia: CompetenciaParaAdicionar = nova
      ? { ...classificacao, nome: nome.trim(), descricao: descricao.trim() }
      : { id: escolha };
    aoAdicionar(competencia, () => {
      setAberto(false);
      limpar();
    });
  };

  return (
    <Dialog open={aberto} onOpenChange={(v) => { setAberto(v); if (!v) limpar(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Adicionar competência
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar competência</DialogTitle>
          <DialogDescription>
            Escolha do catálogo da empresa ou crie uma nova em três níveis, como Desenvolvimento Web › Backend › Autenticação.
            Ela entra com peso 2 e a rubrica em branco para você preencher.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Competência</Label>
            <Select value={escolha} onValueChange={setEscolha}>
              <SelectTrigger aria-label="Competência">
                <SelectValue placeholder="Escolha" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOVA}>Nova competência</SelectItem>
                {grupos.map((grupo) => (
                  <SelectGroup key={grupo.categoria ?? "sem"}>
                    <SelectLabel>{grupo.categoria ?? "Sem classificação"}</SelectLabel>
                    {grupo.especializacoes.flatMap((esp) =>
                      esp.cards.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome}
                          {esp.especializacao && <span className="text-muted-foreground"> · {esp.especializacao}</span>}
                        </SelectItem>
                      )),
                    )}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          {nova && (
            <>
              <CamposHierarquia valor={classificacao} aoMudar={setClassificacao} />

              {sugestoes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Sugestões desta especialização</p>
                  <div className="flex flex-wrap gap-2">
                    {sugestoes.map((s) => (
                      <button
                        key={s.competencia}
                        type="button"
                        className="rounded-full border px-3 py-1 text-xs transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => {
                          setNome(s.competencia);
                          setDescricao(s.descricao ?? "");
                        }}
                      >
                        {s.competencia}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="nova-nome">Competência</Label>
                <Input id="nova-nome" value={nome} placeholder="Ex.: Autenticação" onChange={(e) => setNome(e.target.value)} />
                <p className="text-xs text-muted-foreground">Uma habilidade concreta, com nome curto.</p>
              </div>
              <div className="space-y-1">
                <Label htmlFor="nova-descricao">Descrição</Label>
                <Textarea id="nova-descricao" rows={2} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="destaque" onClick={confirmar} disabled={!valido || salvando}>
            {salvando ? "Adicionando..." : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
