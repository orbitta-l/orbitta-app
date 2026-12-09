// Trilha do liderado (RF18 a RF20): a rota de voo. Cabeçalho noite com a
// ilustração espacial; por cima, o mapa da rota (etapas em órbita, pontos de
// luz das comprovadas) e as conquistas; embaixo, as etapas em abas.
// Só conquistas aparecem como números (regra 11): nada de nível ou prontidão.

import { useEffect, useMemo, useRef, useState } from "react";
import { Compass, Orbit, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoEspacial } from "@/shared/ui/CabecalhoEspacial";
import { Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { PASSOS, type EtapaDaTrilha, type Trilha } from "../api";
import { useAcaoNaEtapa, useMontarTrilha, useTrilha } from "../hooks";
import { MapaDaRota } from "../components/MapaDaRota";
import { CartaoEtapa } from "../components/CartaoEtapa";

const chaveVisto = (pessoaId: string) => `orbitta:trilha-vista:${pessoaId}`;

function Numero({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className="mt-1 font-titulo text-3xl text-foreground">{valor}</p>
    </div>
  );
}

function ListaDeEtapas({
  etapas,
  vazio,
  selecionada,
  recentes,
  refs,
}: {
  etapas: EtapaDaTrilha[];
  vazio: string;
  selecionada: string | null;
  recentes: Set<string>;
  refs: React.MutableRefObject<Map<string, HTMLElement>>;
}) {
  const acao = useAcaoNaEtapa();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();
  if (!etapas.length) return <p className="py-8 text-center text-sm text-muted-foreground">{vazio}</p>;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {etapas.map((etapa) => (
        <CartaoEtapa
          key={etapa.id}
          ref={(el) => {
            if (el) refs.current.set(etapa.id, el);
            else refs.current.delete(etapa.id);
          }}
          etapa={etapa}
          selecionada={selecionada === etapa.id}
          recente={recentes.has(etapa.id)}
          agindo={acao.isPending && acao.variables?.etapaId === etapa.id}
          aoAgir={(tipo, motivo) =>
            acao.mutate(
              { acao: tipo, etapaId: etapa.id, motivo },
              {
                onSuccess: () => {
                  if (tipo === "pedir-ajuste") toast({ title: "Pedido enviado", description: "O líder técnico vai ver o seu pedido de ajuste." });
                },
                onError: (erro) => avisar("Não foi possível atualizar a etapa", erro),
              },
            )
          }
        />
      ))}
    </div>
  );
}

function Rota({ trilha, pessoaId }: { trilha: Trilha; pessoaId: string }) {
  const montar = useMontarTrilha();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();
  const refs = useRef(new Map<string, HTMLElement>());
  const [aba, setAba] = useState("ativas");
  const [selecionada, setSelecionada] = useState<string | null>(null);

  // Comprovadas desde a última visita: acendem com halo uma vez.
  const [vistoEm] = useState(() => Number(localStorage.getItem(chaveVisto(pessoaId)) ?? 0));
  useEffect(() => {
    localStorage.setItem(chaveVisto(pessoaId), String(Date.now()));
  }, [pessoaId, trilha]);

  const grupos = useMemo(() => {
    const ocupando = trilha.etapas.filter((e) => e.status === "ativa" || e.status === "ajuste_pedido");
    const comprovadas = trilha.etapas
      .filter((e) => e.status === "comprovada")
      .sort((a, b) => (a.comprovada_em ?? "").localeCompare(b.comprovada_em ?? ""));
    const pausadas = trilha.etapas.filter((e) => e.status === "pausada");
    const recentes = new Set(comprovadas.filter((e) => vistoEm && new Date(e.comprovada_em!).getTime() > vistoEm).map((e) => e.id));
    const passosFeitos =
      comprovadas.length * PASSOS.length +
      [...ocupando, ...pausadas].reduce((soma, e) => soma + PASSOS.findIndex((p) => p.id === e.passo), 0);
    return { ocupando, comprovadas, pausadas, recentes, passosFeitos };
  }, [trilha, vistoEm]);

  const selecionar = (id: string) => {
    setSelecionada(id);
    setAba("ativas");
    requestAnimationFrame(() => refs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  const completar = () =>
    montar.mutate(undefined, {
      onSuccess: (r) =>
        toast({
          title: r.etapas_novas ? "Rota traçada" : "Nada novo por enquanto",
          description: r.etapas_novas
            ? `${r.etapas_novas} ${r.etapas_novas === 1 ? "etapa entrou" : "etapas entraram"} na sua trilha.`
            : "A trilha usa os desafios, as tecnologias do time e os seus interesses. Quando o líder sincronizar o quadro, novas etapas podem surgir.",
        }),
      onError: (erro) => avisar("Não foi possível montar a trilha", erro),
    });

  const vazia = trilha.etapas.length === 0;
  const temVaga = grupos.ocupando.length < 3;
  const ultimaRecente = grupos.comprovadas.filter((e) => grupos.recentes.has(e.id)).at(-1);

  return (
    <>
      <div className="relative mx-2 -mt-20 rounded-3xl border bg-card p-5 shadow-xl sm:mx-6 sm:p-8">
        {ultimaRecente && (
          <div role="status" className="mb-6 flex items-center gap-3 rounded-2xl border border-marca-cobre bg-card p-4 animate-surgir motion-reduce:animate-none">
            <Sparkles className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-sm text-foreground">
              <span className="font-medium">Etapa de {ultimaRecente.tecnologia} comprovada.</span> Um novo ponto de luz acendeu na sua órbita.
            </p>
          </div>
        )}

        {vazia ? (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <Compass className="h-10 w-10 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="font-titulo text-lg text-foreground">Sua rota ainda não foi traçada</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              A trilha junta até 3 etapas: os desafios que os seus cards mostraram, as tecnologias que o time mais usa e um interesse seu.
              Cada etapa fecha quando um card seu comprova o que você aprendeu.
            </p>
            <Button variant="destaque" className="gap-2" disabled={montar.isPending} onClick={completar}>
              <Orbit className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {montar.isPending ? "Traçando a rota..." : "Montar minha trilha"}
            </Button>
          </div>
        ) : (
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
            <MapaDaRota
              ocupando={grupos.ocupando}
              comprovadas={grupos.comprovadas}
              recentes={grupos.recentes}
              selecionada={selecionada}
              aoSelecionar={selecionar}
            />
            <aside className="rounded-2xl bg-secondary/40 p-5">
              <h2 className="font-subtitulo text-lg text-foreground">Conquistas da rota</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Cada etapa comprovada por um card acende um ponto de luz na sua órbita. Os pontos não apagam.
              </p>
              <div className="mt-5 space-y-4">
                <Numero valor={grupos.comprovadas.length} rotulo="Etapas comprovadas" />
                <Numero valor={trilha.barreirasSuperadas} rotulo="Desafios superados" />
                <Numero valor={grupos.passosFeitos} rotulo="Passos concluídos" />
              </div>
              {temVaga && (
                <Button variant="outline" size="sm" className="mt-6 w-full gap-2" disabled={montar.isPending} onClick={completar}>
                  <Orbit className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  {montar.isPending ? "Procurando etapas..." : "Completar a trilha"}
                </Button>
              )}
            </aside>
          </div>
        )}
      </div>

      {!vazia && (
        <section className="mt-8 rounded-3xl border bg-card p-5 sm:p-8">
          <h2 className="font-subtitulo text-lg text-foreground">Etapas da sua rota</h2>
          <Tabs value={aba} onValueChange={setAba} className="mt-4">
            <TabsList>
              <TabsTrigger value="ativas">Em andamento ({grupos.ocupando.length})</TabsTrigger>
              <TabsTrigger value="comprovadas">Comprovadas ({grupos.comprovadas.length})</TabsTrigger>
              <TabsTrigger value="pausadas">Pausadas ({grupos.pausadas.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="ativas" className="mt-5">
              <ListaDeEtapas etapas={grupos.ocupando} vazio="Nenhuma etapa em andamento. Use “Completar a trilha”." selecionada={selecionada} recentes={grupos.recentes} refs={refs} />
            </TabsContent>
            <TabsContent value="comprovadas" className="mt-5">
              <ListaDeEtapas etapas={[...grupos.comprovadas].reverse()} vazio="As primeiras conquistas acendem aqui." selecionada={selecionada} recentes={grupos.recentes} refs={refs} />
            </TabsContent>
            <TabsContent value="pausadas" className="mt-5">
              <ListaDeEtapas etapas={grupos.pausadas} vazio="Nenhuma etapa pausada." selecionada={selecionada} recentes={grupos.recentes} refs={refs} />
            </TabsContent>
          </Tabs>
        </section>
      )}
    </>
  );
}

export default function MinhaTrilha() {
  const { pessoa } = useAuth();
  const consulta = useTrilha();
  const hoje = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <CabecalhoEspacial saudacao={`Olá, ${pessoa?.nome.split(" ")[0] ?? ""}`} titulo="Sua rota de voo" descricao={hoje.charAt(0).toUpperCase() + hoje.slice(1)} />
      <Consulta consulta={consulta}>{(trilha) => <Rota trilha={trilha} pessoaId={pessoa!.id} />}</Consulta>
    </div>
  );
}
