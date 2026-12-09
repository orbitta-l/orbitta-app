// Avaliação comportamental do líder (RI11, RF10), numa tela só. À esquerda, o
// dossiê do liderado; à direita, uma escada de quatro degraus (a rubrica M1 a
// M4) por competência, mais "ainda não observei". O líder escolhe pelo que
// observou: a autoavaliação do liderado é só técnica e não entra aqui.

import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, CircleDashed, EyeOff, Sparkles } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { useComportamental, useConcluirComportamental } from "../hooks";
import { type DadosComportamental, type Nivel, sugerirComportamental } from "../api";

const NIVEIS: Nivel[] = ["M1", "M2", "M3", "M4"];
const NAO_OBSERVEI = "nao_observei" as const;
type Escolha = Nivel | typeof NAO_OBSERVEI;

function iniciais(nome: string) {
  return nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

function Dossie({ dados }: { dados: DadosComportamental }) {
  const { liderado, autoavaliacao } = dados;
  const enviada = autoavaliacao.status === "concluida";
  const primeiroNome = liderado.nome.split(" ")[0];
  return (
    <aside className="space-y-4 lg:sticky lg:top-6">
      <div className="rounded-3xl bg-primary p-6 text-primary-foreground">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-marca-cobre font-titulo text-lg" aria-hidden="true">
            {iniciais(liderado.nome)}
          </span>
          <div>
            <p className="text-lg font-semibold">{liderado.nome}</p>
            <p className="text-sm text-marca-nevoa">{[liderado.cargo, liderado.vinculo === "estagiario" ? "Estagiário" : "Efetivo"].join(" · ")}</p>
          </div>
        </div>
        <p className="mt-5 text-sm leading-relaxed text-marca-nevoa">
          Escolha, em cada competência, o degrau que você já viu {primeiroNome} fazer. Quando ainda não houve situação, marque "ainda não observei": isso não vira nota baixa.
        </p>
      </div>

      <div className="rounded-3xl border bg-card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          {enviada ? (
            <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <CircleDashed className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          )}
          Autoavaliação técnica {enviada ? "enviada" : "pendente"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {enviada
            ? `${primeiroNome} declarou o nível em ${autoavaliacao.declaradas} ${autoavaliacao.declaradas === 1 ? "competência técnica" : "competências técnicas"}. O que é declarado é ponto de partida: o nível só sobe com cards e etapas.`
            : `${primeiroNome} ainda não enviou. Você pode avaliar o comportamento mesmo assim.`}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">A autoavaliação é só técnica: o comportamento é avaliado só por você.</p>
      </div>

      {dados.tecnica && (dados.tecnica.atual || dados.tecnica.anterior) && (
        <div className="rounded-3xl border bg-card p-5">
          <h2 className="text-sm font-semibold">Autoavaliação técnica, só para leitura</h2>
          <p className="mt-1 text-xs text-muted-foreground">A parte técnica vem dos cards e das etapas; você avalia só o comportamento.</p>
          {[dados.tecnica.atual, dados.tecnica.anterior].map((a, i) =>
            a ? (
              <div key={a.ciclo} className="mt-4">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  {i === 0 ? "Este ciclo" : "Ciclo anterior"} · {a.ciclo === "inicial" ? "inicial" : a.ciclo}
                  {a.status !== "concluida" ? " · pendente" : ""}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {a.respostas.map((r) => (
                    <li key={r.competencia} className="flex justify-between gap-3">
                      <span>{r.competencia}</span>
                      <span className="text-muted-foreground">{r.nivel ?? "não declarou"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
        </div>
      )}
    </aside>
  );
}

function Escada({
  competencia,
  escolha,
  aoEscolher,
}: {
  competencia: DadosComportamental["competencias"][number];
  escolha: Escolha | undefined;
  aoEscolher: (e: Escolha) => void;
}) {
  return (
    <section className="rounded-3xl border bg-card p-5 sm:p-6" aria-labelledby={`comp-${competencia.id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`comp-${competencia.id}`} className="text-lg font-semibold">{competencia.nome}</h2>
        {competencia.especializacao && <span className="text-xs text-muted-foreground">{competencia.especializacao}</span>}
      </div>

      <div role="radiogroup" aria-labelledby={`comp-${competencia.id}`} className="mt-4 grid items-end gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {NIVEIS.map((nivel, i) => {
          const marcado = escolha === nivel;
          return (
            <button
              key={nivel}
              type="button"
              role="radio"
              aria-checked={marcado}
              onClick={() => aoEscolher(nivel)}
              // Degraus sobem da esquerda para a direita (só a altura mínima muda).
              style={{ minHeight: `${7 + i * 1.25}rem` }}
              className={cn(
                "relative flex flex-col rounded-2xl border p-4 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
                marcado ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50 hover:bg-primary/5",
              )}
            >
              <span className={cn("font-titulo text-xs", marcado ? "text-marca-nevoa" : "text-primary")}>{nivel}</span>
              <span className="mt-2 leading-snug">{competencia.rubrica[nivel] ?? "Sem descrição na rubrica."}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          role="radio"
          aria-checked={escolha === NAO_OBSERVEI}
          onClick={() => aoEscolher(NAO_OBSERVEI)}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre",
            escolha === NAO_OBSERVEI ? "border-primary bg-primary text-primary-foreground" : "border-dashed hover:border-primary/50",
          )}
        >
          <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Ainda não observei
        </button>
      </div>
    </section>
  );
}

function Concluida({ dados }: { dados: DadosComportamental }) {
  return (
    <div className="mx-auto max-w-xl p-6">
      <div className="rounded-3xl border bg-card p-10 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" strokeWidth={1.5} aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold">Avaliação comportamental concluída</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {dados.autoavaliacao.status === "concluida"
            ? `A primeira avaliação de ${dados.liderado.nome} está completa: a maturidade já foi calculada.`
            : `Falta ${dados.liderado.nome} enviar a autoavaliação para a primeira avaliação ficar completa.`}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline"><Link to="/lider/time">Voltar ao time</Link></Button>
          <Button asChild><Link to={`/lider/time/${dados.liderado.id}`}>Ver ficha</Link></Button>
        </div>
      </div>
    </div>
  );
}

function Formulario({ dados }: { dados: DadosComportamental }) {
  const navegar = useNavigate();
  const avisar = useAvisoDeErro();
  const concluir = useConcluirComportamental(dados.liderado.id);
  // Notas de um rascunho anterior já preenchem as escolhas.
  const [escolhas, setEscolhas] = useState<Record<string, Escolha>>(() =>
    Object.fromEntries((dados.avaliacao?.notas ?? []).map((n) => [n.competencia_id, n.nivel ?? NAO_OBSERVEI])),
  );

  const [comentario, setComentario] = useState("");
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const sugerir = useMutation({
    mutationFn: () => sugerirComportamental(dados.liderado.id),
    onSuccess: (r) => {
      setEscolhas(Object.fromEntries(r.notas.map((n) => [n.competencia_id, n.nivel ?? NAO_OBSERVEI])));
      setMotivos(Object.fromEntries(r.notas.filter((n) => n.motivo).map((n) => [n.competencia_id, n.motivo])));
      toast({
        title: "Rascunho sugerido",
        description: r.ajudas
          ? `A partir de ${r.ajudas} ${r.ajudas === 1 ? "registro" : "registros"} de ajuda. Revise cada competência antes de concluir.`
          : "Sem registros de ajuda neste ciclo: tudo ficou como ainda não observado. Ajuste pelo que você viu.",
      });
    },
    onError: (erro) => avisar("Não foi possível sugerir o rascunho", erro),
  });

  const feitas = useMemo(() => dados.competencias.filter((c) => escolhas[c.id]).length, [dados.competencias, escolhas]);
  const total = dados.competencias.length;

  const enviar = () =>
    concluir.mutate(
      {
        notas: dados.competencias.map((c) => ({ competencia_id: c.id, nivel: escolhas[c.id] === NAO_OBSERVEI ? null : (escolhas[c.id] as Nivel) })),
        comentario,
      },
      {
        onSuccess: () => navegar(`/lider/time/${dados.liderado.id}`),
        onError: (erro) => avisar("Não foi possível concluir a avaliação", erro),
      },
    );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6">
      <Link to="/lider/avaliacoes" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        Avaliações
      </Link>
      <CabecalhoPagina
        titulo="Avaliação comportamental"
        descricao={`Ciclo ${!dados.ciclo || dados.ciclo === "inicial" ? "inicial" : dados.ciclo}. Só as competências comportamentais do modelo do cargo; a parte técnica vem dos cards.`}
        acoes={
          <Button variant="destaque" className="gap-2" disabled={sugerir.isPending} onClick={() => sugerir.mutate()}>
            <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {sugerir.isPending ? "Sugerindo..." : "Sugerir rascunho com IA"}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Dossie dados={dados} />
        <div className="space-y-4">
          {dados.competencias.map((c) => (
            <div key={c.id}>
              <Escada competencia={c} escolha={escolhas[c.id]} aoEscolher={(e) => setEscolhas((atual) => ({ ...atual, [c.id]: e }))} />
              {motivos[c.id] && <p className="mt-1 px-2 text-xs text-muted-foreground">Rascunho da IA: {motivos[c.id]}</p>}
            </div>
          ))}
          <div className="space-y-1.5 rounded-3xl border bg-card p-5">
            <Label htmlFor="comentario-lider">Comentário para {dados.liderado.nome.split(" ")[0]} <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Textarea id="comentario-lider" rows={3} value={comentario} onChange={(e) => setComentario(e.target.value.slice(0, 500))} placeholder="O que foi bom neste trimestre e o que vale praticar no próximo." />
            <p className="text-xs text-muted-foreground">Vai junto do aviso de conclusão que {dados.liderado.nome.split(" ")[0]} recebe.</p>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 backdrop-blur md:left-[var(--largura-barra)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-2 w-40 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
              <div className="h-full rounded-full bg-marca-cobre transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(feitas / total) * 100}%` }} />
            </div>
            <p className="text-sm text-muted-foreground">{feitas} de {total} competências</p>
          </div>
          <Button size="lg" disabled={feitas < total || concluir.isPending} onClick={enviar}>
            {concluir.isPending ? "Concluindo..." : "Concluir avaliação"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AvaliacaoComportamental() {
  const { pessoaId } = useParams();
  const consulta = useComportamental(pessoaId);
  return (
    <Consulta consulta={consulta}>
      {(dados) => (dados.avaliacao?.status === "concluida" ? <Concluida dados={dados} /> : <Formulario dados={dados} />)}
    </Consulta>
  );
}
