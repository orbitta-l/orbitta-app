// Avaliação comportamental do líder (RI11, RF10), numa tela só. À esquerda, o
// dossiê do liderado; à direita, uma escada de quatro degraus (a rubrica M1 a
// M4) por competência, mais "ainda não observei". O líder escolhe pelo que
// observou: a autoavaliação do liderado é só técnica e não entra aqui.

import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, CircleDashed, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { useComportamental, useConcluirComportamental } from "../hooks";
import type { DadosComportamental, Nivel } from "../api";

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

  const feitas = useMemo(() => dados.competencias.filter((c) => escolhas[c.id]).length, [dados.competencias, escolhas]);
  const total = dados.competencias.length;

  const enviar = () =>
    concluir.mutate(
      dados.competencias.map((c) => ({ competencia_id: c.id, nivel: escolhas[c.id] === NAO_OBSERVEI ? null : (escolhas[c.id] as Nivel) })),
      {
        onSuccess: () => navegar(`/lider/time/${dados.liderado.id}`),
        onError: (erro) => avisar("Não foi possível concluir a avaliação", erro),
      },
    );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6">
      <Link to="/lider/time" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        Time
      </Link>
      <CabecalhoPagina titulo="Avaliação comportamental" descricao="Primeira avaliação. Só as competências comportamentais do modelo do cargo; a parte técnica vem dos cards." />

      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Dossie dados={dados} />
        <div className="space-y-4">
          {dados.competencias.map((c) => (
            <Escada
              key={c.id}
              competencia={c}
              escolha={escolhas[c.id]}
              aoEscolher={(e) => setEscolhas((atual) => ({ ...atual, [c.id]: e }))}
            />
          ))}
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
