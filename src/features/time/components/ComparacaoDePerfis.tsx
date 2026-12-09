// Comparação de perfis (RF23): o líder escolhe de 2 a 4 liderados do próprio
// time. Radar de competências (até 2 pessoas por radar; com 3 ou 4, pequenos
// radares lado a lado) e tabela por competência. Pessoas em ordem alfabética,
// sem ordenar do melhor para o pior; só o líder vê.

import { useMemo, useState } from "react";
import { GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Consulta } from "@/shared/ui/Pagina";
import { FiltroSegmentado, FiltroSelecao, LinhaDeFiltros, RadarDeNiveis } from "@/features/painel/components/GraficosFiltraveis";
import { useComparacao } from "../hooks";
import { type FiltrosDaComparacao, gruposDeRadar, linhasDaComparacao, MAXIMO_COMPARACAO, MINIMO_COMPARACAO, selecaoValida } from "../time";

const ANEL = ["-", "M1", "M2", "M3", "M4"];

function Resultado({ pessoas }: { pessoas: { id: string; nome: string }[] }) {
  const consulta = useComparacao(pessoas);
  const [filtros, setFiltros] = useState<FiltrosDaComparacao>({});

  return (
    <Consulta consulta={consulta}>
      {(dados) => {
        const { pessoas: ordem, competencias } = linhasDaComparacao(dados, filtros);
        const todas = linhasDaComparacao(dados, {}).competencias;
        const categorias = [...new Set(todas.map((c) => c.categoria).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b, "pt-BR"));
        const especializacoes = [...new Set(todas.filter((c) => !filtros.categoria || c.categoria === filtros.categoria).map((c) => c.especializacao).filter((e): e is string => !!e))].sort((a, b) => a.localeCompare(b, "pt-BR"));
        const nome = new Map(ordem.map((p) => [p.id, p.nome]));
        const grupos = gruposDeRadar(ordem.map((p) => p.id));

        return (
          <div className="space-y-6">
            <LinhaDeFiltros aoLimpar={filtros.tipo || filtros.categoria || filtros.especializacao ? () => setFiltros({}) : undefined}>
              <FiltroSegmentado
                rotulo="Tipo"
                valor={filtros.tipo ?? "todas"}
                opcoes={[
                  { valor: "todas", rotulo: "Todas" },
                  { valor: "tecnica", rotulo: "Técnica" },
                  { valor: "comportamental", rotulo: "Comportamental" },
                ]}
                aoMudar={(v) => setFiltros((f) => ({ ...f, tipo: v === "todas" ? undefined : (v as FiltrosDaComparacao["tipo"]) }))}
              />
              <FiltroSelecao rotulo="Categoria" valor={filtros.categoria ?? ""} opcoes={categorias.map((c) => ({ valor: c, rotulo: c }))} aoMudar={(v) => setFiltros((f) => ({ ...f, categoria: v || undefined, especializacao: undefined }))} todas="Todas" />
              <FiltroSelecao rotulo="Especialização" valor={filtros.especializacao ?? ""} opcoes={especializacoes.map((e) => ({ valor: e, rotulo: e }))} aoMudar={(v) => setFiltros((f) => ({ ...f, especializacao: v || undefined }))} todas="Todas" />
            </LinhaDeFiltros>

            {competencias.length < 3 ? (
              <p className="text-sm text-muted-foreground">O radar precisa de 3 competências ou mais neste filtro; a tabela abaixo mostra o que há.</p>
            ) : (
              <div className={cn("grid gap-6", grupos.length > 1 && "sm:grid-cols-2")}>
                {grupos.map((grupo) => (
                  <div key={grupo.join("-")} className="rounded-2xl border p-4">
                    {grupo.length === 1 && <p className="mb-2 font-subtitulo text-base">{nome.get(grupo[0])}</p>}
                    <RadarDeNiveis
                      altura={grupos.length > 1 ? 260 : 360}
                      eixos={competencias.map((c) => ({ rotulo: c.nome, ...Object.fromEntries(grupo.map((id) => [id, c.niveis[id]])) }))}
                      series={grupo.map((id, i) => ({ chave: id, nome: nome.get(id) ?? "", serie: (i + 1) as 1 | 2, tracejada: i === 1 }))}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Nível comprovado por competência, pessoas em ordem alfabética</caption>
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-2 pr-4 font-medium">Competência</th>
                    {ordem.map((p) => (
                      <th key={p.id} scope="col" className="py-2 pr-4 font-medium">{p.nome}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {competencias.map((c) => (
                    <tr key={c.id}>
                      <th scope="row" className="py-2 pr-4 font-normal">
                        {c.nome}
                        {c.categoria && <span className="block text-xs text-muted-foreground">{c.categoria}</span>}
                      </th>
                      {ordem.map((p) => (
                        <td key={p.id} className="py-2 pr-4">{ANEL[c.niveis[p.id] ?? 0]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }}
    </Consulta>
  );
}

export function ComparacaoDePerfis({ liderados }: { liderados: { id: string; nome: string }[] }) {
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [comparando, setComparando] = useState(false);
  const ordenados = useMemo(() => [...liderados].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), [liderados]);
  const alternar = (id: string) =>
    setEscolhidos((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : atual.length < MAXIMO_COMPARACAO ? [...atual, id] : atual));
  const pessoas = ordenados.filter((l) => escolhidos.includes(l.id));

  return (
    <Dialog onOpenChange={(aberto) => !aberto && (setEscolhidos([]), setComparando(false))}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2" disabled={liderados.length < MINIMO_COMPARACAO}>
          <GitCompareArrows className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Comparar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] w-[92vw] max-w-5xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Comparar perfis</DialogTitle>
          <DialogDescription>
            Escolha de {MINIMO_COMPARACAO} a {MAXIMO_COMPARACAO} liderados do seu time. As pessoas aparecem em ordem alfabética; a comparação não ordena ninguém do melhor para o pior.
          </DialogDescription>
        </DialogHeader>

        <fieldset>
          <legend className="sr-only">Liderados para comparar</legend>
          <div className="flex flex-wrap gap-2">
            {ordenados.map((l) => {
              const marcado = escolhidos.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  role="checkbox"
                  aria-checked={marcado}
                  onClick={() => (alternar(l.id), setComparando(false))}
                  disabled={!marcado && escolhidos.length >= MAXIMO_COMPARACAO}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre disabled:opacity-40",
                    marcado ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50",
                  )}
                >
                  {l.nome}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{escolhidos.length} de {MAXIMO_COMPARACAO} escolhidos</p>
          <Button disabled={!selecaoValida(escolhidos, ordenados.map((l) => l.id))} onClick={() => setComparando(true)}>
            Comparar {escolhidos.length >= MINIMO_COMPARACAO ? `${escolhidos.length} pessoas` : ""}
          </Button>
        </div>

        {comparando && selecaoValida(escolhidos, ordenados.map((l) => l.id)) && <Resultado pessoas={pessoas} />}
      </DialogContent>
    </Dialog>
  );
}
