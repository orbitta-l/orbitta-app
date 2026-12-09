// Autoavaliação técnica do liderado (RI10: RF07 e RF08). Primeiro as
// competências técnicas do cargo (obrigatórias); depois, à vontade, as de outras
// áreas do catálogo: o liderado escolhe uma categoria, uma especialização e marca
// o que faz hoje em cada competência, ou "ainda não conheço". "Quero aprender"
// vira interesse para a trilha. Comportamento não entra aqui: é do líder.
// O que é declarado é ponto de partida (evidência fraca) e nunca sobe nível
// sozinho. Dá para refazer quando quiser; o rascunho fica no navegador.

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Compass, Sparkle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoEspacial } from "@/shared/ui/CabecalhoEspacial";
import { Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { useAutoavaliacao, useEnviarAutoavaliacao } from "../hooks";
import type { Autoavaliacao as Dados, Declaracao } from "../api";
import { CompetenciaParaDeclarar, type Resposta } from "../components/CompetenciaParaDeclarar";
import { ExplorarCategorias } from "../components/ExplorarCategorias";

const MAX_QUERO_APRENDER = 10;

interface Rascunho {
  respostas: Record<string, Resposta>;
  queroAprender: string[];
}

function rascunhoDoServidor(dados: Dados): Rascunho {
  return {
    respostas: Object.fromEntries(dados.respostas.map((r) => [r.competencia_id, r.nivel])),
    queroAprender: dados.quero_aprender,
  };
}

function lerRascunho(chave: string): Rascunho | null {
  try {
    const salvo = JSON.parse(localStorage.getItem(chave) ?? "null");
    return salvo && typeof salvo.respostas === "object" && Array.isArray(salvo.queroAprender) ? salvo : null;
  } catch {
    return null;
  }
}

function Formulario({ dados, pessoaId }: { dados: Dados; pessoaId: string }) {
  const enviar = useEnviarAutoavaliacao();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();
  const chave = `orbitta:autoavaliacao-tecnica:${pessoaId}`;

  const [rascunho, setRascunho] = useState<Rascunho>(() => lerRascunho(chave) ?? rascunhoDoServidor(dados));
  const [alterado, setAlterado] = useState(() => lerRascunho(chave) !== null);

  useEffect(() => {
    if (alterado) localStorage.setItem(chave, JSON.stringify(rascunho));
  }, [alterado, chave, rascunho]);

  const doCargo = useMemo(() => new Set(dados.do_cargo.map((c) => c.id)), [dados.do_cargo]);
  const quero = useMemo(() => new Set(rascunho.queroAprender), [rascunho.queroAprender]);
  const podeQuererMais = quero.size < MAX_QUERO_APRENDER;

  const feitasDoCargo = dados.do_cargo.filter((c) => rascunho.respostas[c.id] !== undefined).length;
  const outras = Object.entries(rascunho.respostas).filter(([id, r]) => r !== undefined && !doCargo.has(id)).length;
  const completo = feitasDoCargo === dados.do_cargo.length;
  const enviada = dados.status === "concluida";

  const responder = (id: string, r: Resposta) => {
    setAlterado(true);
    setRascunho((atual) => {
      const respostas = { ...atual.respostas };
      if (r === undefined) delete respostas[id];
      else respostas[id] = r;
      return { ...atual, respostas };
    });
  };

  const alternarQuero = (id: string) => {
    setAlterado(true);
    setRascunho((atual) => ({
      ...atual,
      queroAprender: atual.queroAprender.includes(id) ? atual.queroAprender.filter((x) => x !== id) : [...atual.queroAprender, id],
    }));
  };

  const salvar = () => {
    const respostas: Declaracao[] = Object.entries(rascunho.respostas)
      .filter((par): par is [string, Declaracao["nivel"]] => par[1] !== undefined)
      .map(([competencia_id, nivel]) => ({ competencia_id, nivel }));
    enviar.mutate(
      { respostas, quero_aprender: rascunho.queroAprender },
      {
        onSuccess: (r) => {
          localStorage.removeItem(chave);
          setAlterado(false);
          toast({
            title: enviada ? "Autoavaliação atualizada" : "Ponto de partida marcado",
            description: `${r.declaradas} ${r.declaradas === 1 ? "competência declarada" : "competências declaradas"}. Elas aparecem para o seu líder como declaradas e ganham brilho quando os seus cards comprovam.`,
          });
        },
        onError: (erro) => avisar("Não foi possível enviar a autoavaliação", erro),
      },
    );
  };

  return (
    <>
      <div className="relative mx-2 -mt-20 space-y-10 rounded-3xl border bg-card p-5 shadow-xl sm:mx-6 sm:p-8">
        {enviada && !alterado && (
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-marca-cobre p-4">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <p className="flex-1 text-sm text-foreground">
              Autoavaliação enviada. Quando aprender algo novo ou quiser declarar outra área, mude aqui e salve de novo.
            </p>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link to="/liderado">
                <Sparkle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Ver minha estrela
              </Link>
            </Button>
          </div>
        )}

        <section aria-labelledby="titulo-do-cargo">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Obrigatório</p>
          <h2 id="titulo-do-cargo" className="mt-2 font-subtitulo text-xl text-foreground">Do seu cargo: {dados.cargo}</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Em cada competência, escolha a frase que mais parece com o que você faz hoje. Não é nota: é o seu ponto de partida, e só os seus
            cards e etapas fazem o nível subir.
          </p>
          <div className="mt-5 space-y-3">
            {dados.do_cargo.length === 0 ? (
              <p className="text-sm text-muted-foreground">O modelo do seu cargo ainda não tem competências técnicas. Declare as áreas que você conhece abaixo.</p>
            ) : (
              dados.do_cargo.map((c) => (
                <CompetenciaParaDeclarar
                  key={c.id}
                  competencia={c}
                  contexto={c.especializacao}
                  resposta={rascunho.respostas[c.id]}
                  obrigatoria
                  queroAprender={quero.has(c.id)}
                  podeQuererMais={podeQuererMais}
                  aoResponder={(r) => responder(c.id, r)}
                  aoAlternarQueroAprender={() => alternarQuero(c.id)}
                />
              ))
            )}
          </div>
        </section>

        <section aria-labelledby="titulo-outras">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Opcional</p>
          <h2 id="titulo-outras" className="mt-2 flex items-center gap-2 font-subtitulo text-xl text-foreground">
            <Compass className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
            Outras áreas que você conhece
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Escolha uma categoria e uma especialização e responda só o que conhece. Pode trocar de categoria à vontade: tudo o que você marcar
            fica guardado e entra no mapa de habilidades do time.
          </p>
          <div className="mt-5">
            <ExplorarCategorias
              categorias={dados.categorias}
              respostas={rascunho.respostas}
              queroAprender={quero}
              doCargo={doCargo}
              podeQuererMais={podeQuererMais}
              aoResponder={responder}
              aoAlternarQueroAprender={alternarQuero}
            />
          </div>
        </section>
      </div>

      <div className="sticky bottom-0 z-20 mt-6 border-t bg-background/95 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-3">
          <div className="flex items-center gap-3">
            <div className="h-2 w-40 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
              <div
                className="h-full rounded-full bg-marca-cobre transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${dados.do_cargo.length ? (feitasDoCargo / dados.do_cargo.length) * 100 : 100}%` }}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {feitasDoCargo} de {dados.do_cargo.length} do cargo · {outras} de outras áreas · {quero.size} para aprender
            </p>
          </div>
          <Button size="lg" variant="destaque" className="gap-2" disabled={!completo || enviar.isPending || (enviada && !alterado)} onClick={salvar}>
            <Sparkle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {enviar.isPending ? "Enviando..." : enviada ? "Salvar alterações" : "Enviar autoavaliação"}
          </Button>
        </div>
      </div>
    </>
  );
}

export default function Autoavaliacao() {
  const { pessoa } = useAuth();
  const consulta = useAutoavaliacao();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <CabecalhoEspacial
        saudacao={`Olá, ${pessoa?.nome.split(" ")[0] ?? ""}`}
        titulo="Autoavaliação técnica"
        descricao="Marque o que você já faz. É o seu ponto de partida: a sua estrela acende com o que os seus cards comprovam."
      />
      <Consulta consulta={consulta}>{(dados) => <Formulario dados={dados} pessoaId={pessoa!.id} />}</Consulta>
    </div>
  );
}
