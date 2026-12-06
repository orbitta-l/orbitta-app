// Passo 3 do RH: cargos e modelos em duas abas, cada uma com o seu desenho.
// "A fazer": uma fila de tarefas; cada cargo numa linha com o próximo passo
//   em destaque e uma ação só para ele.
// "Aprovados": uma galeria de cards da marca, para consultar ou editar.

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BadgeCheck, ClipboardList, Eye, Hammer, Layers, Loader2, Pencil, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Consulta } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { ApagarModeloDialog } from "../components/ApagarModeloDialog";
import { JornadaRh } from "../components/JornadaRh";
import { SeletorCbo } from "../components/SeletorCbo";
import { useAbrirNovaVersao, useCargos, useCriarModeloEmBranco, useDefinirCbo, useGerarModelo } from "../hooks";
import type { listarCargos } from "../api";

type Cargo = Awaited<ReturnType<typeof listarCargos>>[number];

/** Separa as versões do cargo: a que vale, o rascunho em edição e a última versão criada. */
function versoes(cargo: Cargo) {
  const modelos = [...cargo.modelos_cargo].sort((a, b) => b.versao - a.versao);
  return {
    aprovado: modelos.find((m) => m.status === "aprovado"),
    rascunho: modelos.find((m) => m.status === "rascunho"),
    ultimaVersao: modelos[0]?.versao ?? 0,
  };
}

const totalCompetencias = (modelo: { modelo_competencias: unknown }) =>
  (modelo.modelo_competencias as { count: number }[] | null)?.[0]?.count ?? 0;

const nomeDaArea = (cargo: Cargo) => (cargo.areas as { nome: string } | null)?.nome;
const cboDoCargo = (cargo: Cargo) => cargo.referencias_publicas as { codigo: string; titulo: string } | null;

function useAcoesCargo() {
  const { empresa } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const gerar = useGerarModelo();
  const emBranco = useCriarModeloEmBranco();
  const novaVersao = useAbrirNovaVersao();
  const definirCbo = useDefinirCbo();
  const [gerandoPara, setGerandoPara] = useState<string | null>(null);

  const falhou = (titulo: string) => (erro: unknown) =>
    toast({ variant: "destructive", title: titulo, description: mensagemDeErro(erro) });
  const abrir = (id: string) => navigate(`/rh/modelos/${id}`);

  return {
    gerandoPara,
    ocupado: gerar.isPending || emBranco.isPending || novaVersao.isPending,
    salvandoCbo: definirCbo.isPending,
    gerarComIa: (cargoId: string) => {
      setGerandoPara(cargoId);
      gerar.mutate(cargoId, {
        onSuccess: ({ modelo_id, avisos }) => {
          if (avisos.length) toast({ title: "Modelo gerado com avisos", description: avisos.join(" ") });
          abrir(modelo_id);
        },
        onError: falhou("Não foi possível gerar o modelo"),
        onSettled: () => setGerandoPara(null),
      });
    },
    montarAMao: (cargoId: string, versaoAnterior: number) =>
      emBranco.mutate(
        { empresaId: empresa?.id ?? "", cargoId, versaoAnterior },
        { onSuccess: abrir, onError: falhou("Não foi possível criar o rascunho") },
      ),
    editarNovaVersao: (modeloId: string) =>
      novaVersao.mutate(modeloId, { onSuccess: abrir, onError: falhou("Não foi possível abrir a nova versão") }),
    definirCbo: (cargoId: string, cboId: string) =>
      definirCbo.mutate({ cargoId, cboId }, { onError: falhou("Não foi possível salvar a ocupação") }),
  };
}

type Acoes = ReturnType<typeof useAcoesCargo>;

// ---------- Aba "A fazer": fila de tarefas ----------

function TarefaDoCargo({ cargo, acoes }: { cargo: Cargo; acoes: Acoes }) {
  const { rascunho, ultimaVersao } = versoes(cargo);
  const gerandoEste = acoes.gerandoPara === cargo.id;
  const cbo = cboDoCargo(cargo);
  const area = nomeDaArea(cargo);

  const proximo = rascunho
    ? { texto: "Revisar e aprovar o modelo", detalhe: `O rascunho da versão ${rascunho.versao} está pronto para revisão.` }
    : !cargo.cbo_id
      ? { texto: "Escolher a ocupação CBO", detalhe: "Ela é a base técnica do modelo deste cargo." }
      : { texto: "Gerar o modelo", detalhe: "A IA monta as competências e a rubrica a partir da CBO, da SFIA e dos valores da empresa." };

  return (
    <li className="rounded-2xl border bg-card p-6 md:p-7">
      <div className="grid gap-6 md:grid-cols-[auto_1fr_auto] md:items-center">
        <div className="flex items-center gap-4 md:flex-col md:gap-1 md:text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted/60 text-xl font-semibold text-foreground">
            {cargo.nivel_ordem}
          </span>
          <span className="text-xs text-muted-foreground">nível</span>
        </div>

        <div className="min-w-0 space-y-3">
          <div>
            <h3 className="text-lg font-semibold">{cargo.nome}</h3>
            <p className="text-sm text-muted-foreground">
              {[area, cbo ? `CBO ${cbo.codigo} · ${cbo.titulo}` : null].filter(Boolean).join(" · ") || "Sem área e sem ocupação CBO"}
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-marca-cobre" aria-hidden="true" />
            <p className="text-sm">
              <span className="font-medium">Próximo passo: {proximo.texto}.</span>{" "}
              <span className="text-muted-foreground">{proximo.detalhe}</span>
            </p>
          </div>
          {!cargo.cbo_id && !rascunho && (
            <div className="max-w-md">
              <SeletorCbo valor={cargo.cbo_id} desabilitado={acoes.salvandoCbo} aoMudar={(cboId) => acoes.definirCbo(cargo.id, cboId)} />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 md:items-end">
          {rascunho ? (
            <Button asChild size="lg" className="w-full gap-2 md:w-auto">
              <Link to={`/rh/modelos/${rascunho.id}`}>
                <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Revisar rascunho
              </Link>
            </Button>
          ) : (
            <>
              <Button
                size="lg"
                variant="destaque"
                className="w-full gap-2 md:w-auto"
                disabled={!cargo.cbo_id || acoes.ocupado}
                title={cargo.cbo_id ? undefined : "Escolha a ocupação CBO antes"}
                onClick={() => acoes.gerarComIa(cargo.id)}
              >
                {gerandoEste ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                )}
                {gerandoEste ? "Gerando (até 2 min)..." : "Gerar com IA"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full gap-2 text-muted-foreground md:w-auto"
                disabled={acoes.ocupado}
                onClick={() => acoes.montarAMao(cargo.id, ultimaVersao)}
              >
                <Hammer className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Prefiro montar à mão
              </Button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}

function AbaAFazer({ cargos, acoes, verAprovados }: { cargos: Cargo[]; acoes: Acoes; verAprovados: () => void }) {
  if (cargos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center">
        <BadgeCheck className="h-10 w-10 text-primary" strokeWidth={1.5} aria-hidden="true" />
        <div>
          <p className="text-lg font-medium">Nenhuma pendência</p>
          <p className="mt-1 text-sm text-muted-foreground">Todos os cargos têm modelo aprovado.</p>
        </div>
        <Button variant="outline" onClick={verAprovados}>Ver aprovados</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {cargos.length === 1 ? "1 cargo precisa" : `${cargos.length} cargos precisam`} de modelo, do nível de entrada ao topo.
        </p>
        <Button asChild variant="outline" size="sm" className="gap-2">
          <Link to="/rh/conferencia">
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Acrescentar cargos
          </Link>
        </Button>
      </div>
      <ol className="space-y-4">
        {cargos.map((cargo) => (
          <TarefaDoCargo key={cargo.id} cargo={cargo} acoes={acoes} />
        ))}
      </ol>
    </div>
  );
}

// ---------- Aba "Aprovados": galeria de cards ----------

function CardAprovado({ cargo, acoes }: { cargo: Cargo; acoes: Acoes }) {
  const { aprovado, rascunho } = versoes(cargo);
  if (!aprovado) return null;
  const cbo = cboDoCargo(cargo);
  const area = nomeDaArea(cargo);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card">
      <header className="bg-marca-noite px-6 py-5 text-white">
        <p className="flex items-center gap-1.5 text-xs font-medium text-marca-cobre">
          <BadgeCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Aprovado · versão {aprovado.versao}
        </p>
        <h3 className="mt-2 font-subtitulo text-xl leading-tight">{cargo.nome}</h3>
        <p className="mt-1 text-xs text-marca-nevoa">{area ?? "Sem área"}</p>
      </header>

      <div className="flex flex-1 flex-col gap-5 p-6">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs text-muted-foreground">Competências</dt>
            <dd className="text-3xl font-semibold">{totalCompetencias(aprovado)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Nível na carreira</dt>
            <dd className="text-3xl font-semibold">{cargo.nivel_ordem}</dd>
          </div>
        </dl>

        <div className="space-y-1 text-sm">
          <p className="text-muted-foreground">
            CBO <span className="font-medium text-foreground">{cbo ? `${cbo.codigo} · ${cbo.titulo}` : "não definida"}</span>
          </p>
          {aprovado.aprovado_em && (
            <p className="text-muted-foreground">
              Aprovado em <span className="font-medium text-foreground">{new Date(aprovado.aprovado_em).toLocaleDateString("pt-BR")}</span>
            </p>
          )}
        </div>

        {rascunho && (
          <p className="rounded-lg bg-marca-cobre/20 px-3 py-2 text-xs text-marca-preto">
            A versão {rascunho.versao} está em edição. Esta continua valendo até você aprovar a nova.
          </p>
        )}
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t px-6 py-4">
        <Button asChild variant="outline" size="sm" className="gap-2">
          <Link to={`/rh/modelos/${aprovado.id}`}>
            <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Ver modelo
          </Link>
        </Button>
        {rascunho ? (
          <Button asChild size="sm" className="gap-2">
            <Link to={`/rh/modelos/${rascunho.id}`}>
              <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Continuar edição
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="ghost" className="gap-2" disabled={acoes.ocupado} onClick={() => acoes.editarNovaVersao(aprovado.id)}>
            <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Editar
          </Button>
        )}
        <ApagarModeloDialog
          cargoId={cargo.id}
          cargoNome={cargo.nome}
          totalVersoes={cargo.modelos_cargo.length}
          className="ml-auto"
        />
      </footer>
    </article>
  );
}

function AbaAprovados({ cargos, acoes }: { cargos: Cargo[]; acoes: Acoes }) {
  if (cargos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
        <p className="text-lg font-medium">Nenhum modelo aprovado ainda</p>
        <p className="mt-1 text-sm text-muted-foreground">Os cargos aparecem aqui assim que você aprovar o modelo de cada um.</p>
      </div>
    );
  }
  return (
    <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {cargos.map((cargo) => (
        <li key={cargo.id}>
          <CardAprovado cargo={cargo} acoes={acoes} />
        </li>
      ))}
    </ul>
  );
}

// ---------- Abas ----------

function CartaoDaAba({ valor, icone: Icone, titulo, quantidade, descricao, children }: {
  valor: string;
  icone: typeof ClipboardList;
  titulo: string;
  quantidade: number;
  descricao: string;
  children?: React.ReactNode;
}) {
  return (
    <TabsTrigger
      value={valor}
      className={cn(
        "flex h-auto flex-col items-stretch gap-3 rounded-2xl border bg-card p-5 text-left font-normal text-foreground shadow-none",
        "data-[state=active]:border-primary data-[state=active]:bg-primary/[0.04] data-[state=active]:shadow-none",
        "hover:border-primary/40",
      )}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-medium">
          <Icone className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
          {titulo}
        </span>
        <span className="text-3xl font-semibold">{quantidade}</span>
      </span>
      <span className="whitespace-normal text-xs text-muted-foreground">{descricao}</span>
      {children}
    </TabsTrigger>
  );
}

function ConteudoCargos({ lista }: { lista: Cargo[] }) {
  const acoes = useAcoesCargo();
  const aprovados = lista.filter((c) => versoes(c).aprovado);
  const aFazer = lista.filter((c) => !versoes(c).aprovado);
  const [parametros] = useSearchParams();
  // ?aba=aprovados abre direto a galeria (vindo da animação de aprovação).
  const [aba, setAba] = useState(
    parametros.get("aba") === "aprovados" || aFazer.length === 0 ? "aprovados" : "a-fazer",
  );

  return (
    <Tabs value={aba} onValueChange={setAba}>
      <TabsList className="grid h-auto w-full grid-cols-1 gap-4 bg-transparent p-0 sm:grid-cols-2">
        <CartaoDaAba
          valor="a-fazer"
          icone={ClipboardList}
          titulo="A fazer"
          quantidade={aFazer.length}
          descricao="Cargos sem modelo ou com rascunho em revisão."
        />
        <CartaoDaAba
          valor="aprovados"
          icone={BadgeCheck}
          titulo="Aprovados"
          quantidade={aprovados.length}
          descricao={`${aprovados.length} de ${lista.length} cargo(s) com modelo valendo.`}
        >
          <Progress value={(aprovados.length / lista.length) * 100} className="h-1.5" aria-label="Cargos com modelo aprovado" />
        </CartaoDaAba>
      </TabsList>

      <TabsContent value="a-fazer" className="mt-10">
        <AbaAFazer cargos={aFazer} acoes={acoes} verAprovados={() => setAba("aprovados")} />
      </TabsContent>
      <TabsContent value="aprovados" className="mt-10">
        <AbaAprovados cargos={aprovados} acoes={acoes} />
      </TabsContent>
    </Tabs>
  );
}

export default function RhCargos() {
  const cargos = useCargos();

  return (
    <JornadaRh passo="modelos">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-marca-noite text-marca-cobre">
            <Layers className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-titulo text-2xl">Cargos e modelos</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Cada cargo precisa de um modelo aprovado: as competências, o peso de cada uma e a rubrica de cada nível.
            </p>
          </div>
        </div>
      </header>

      <Consulta consulta={cargos}>
        {(lista) =>
          lista.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 p-10 text-center">
              <p className="font-medium">Nenhum cargo ainda</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Confirme os cargos da empresa na conferência. Se a empresa não tiver descrição de cargos, a trilha padrão de tecnologia resolve.
              </p>
              <Button asChild>
                <Link to="/rh/conferencia">Ir para a conferência</Link>
              </Button>
            </Card>
          ) : (
            <ConteudoCargos lista={lista} />
          )
        }
      </Consulta>
    </JornadaRh>
  );
}
