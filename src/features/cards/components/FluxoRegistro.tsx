// Fluxo guiado do registro do card (PRD seção 4): uma pergunta por vez, com
// barra de progresso, em até um minuto. Tecnologias, dificuldade, barreira e
// ajuda. O texto da dificuldade vai só para o extrator; fica guardado o tema.

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Plus, Search, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { BARREIRAS, type Barreira, buscarTecnologias, FRASES_DIFICULDADE, type MeuCard } from "../cards";
import { useCatalogoTecnologias, useColegas, useRegistrarCard } from "../hooks";

const PERGUNTAS = ["Tecnologias", "Dificuldade", "Barreira", "Ajuda"] as const;

interface Respostas {
  tecnologias: string[];
  dificuldade: number | null;
  textoDificuldade: string;
  impedimento: Barreira;
  impedimentoOutro: string;
  ajudas: string[];
}

function respostasIniciais(card: MeuCard): Respostas {
  const r = card.registro;
  return {
    tecnologias: r?.tecnologias ?? [],
    dificuldade: r?.dificuldade ?? null,
    textoDificuldade: "",
    impedimento: (r?.impedimento as Barreira) ?? "nenhum",
    impedimentoOutro: r?.impedimentoOutro ?? "",
    ajudas: r?.ajudas ?? [],
  };
}

const OPCAO =
  "flex w-full items-start gap-3 rounded-xl border bg-card px-4 py-3 text-left text-sm outline-none transition-colors hover:border-marca-cobre/60 focus-visible:ring-2 focus-visible:ring-marca-cobre";
const OPCAO_MARCADA = "border-marca-cobre bg-marca-cobre/10";

function Marcador({ marcado, redondo = true }: { marcado: boolean; redondo?: boolean }) {
  return (
    <span
      className={cn(
        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border",
        redondo ? "rounded-full" : "rounded",
        marcado ? "border-marca-cobre bg-marca-cobre text-marca-preto" : "border-muted-foreground/50",
      )}
      aria-hidden="true"
    >
      {marcado && <Check className="h-3 w-3" strokeWidth={2} />}
    </span>
  );
}

function PerguntaTecnologias({ r, mudar }: { r: Respostas; mudar: (p: Partial<Respostas>) => void }) {
  const catalogo = useCatalogoTecnologias();
  const [busca, setBusca] = useState("");
  const achadas = useMemo(() => buscarTecnologias(busca, catalogo.data ?? []).filter((t) => !r.tecnologias.includes(t.nome)).slice(0, 12), [busca, catalogo.data, r.tecnologias]);
  const termo = busca.trim();
  const podeUsarTermo = termo.length >= 2 && !achadas.length && !r.tecnologias.some((t) => t.toLowerCase() === termo.toLowerCase());
  const alternar = (nome: string) =>
    mudar({ tecnologias: r.tecnologias.includes(nome) ? r.tecnologias.filter((t) => t !== nome) : [...r.tecnologias, nome].slice(0, 10) });

  return (
    <fieldset>
      <legend className="font-subtitulo text-lg">Quais tecnologias você usou neste card?</legend>
      <p className="mt-1 text-sm text-muted-foreground">Escolha uma ou mais. Busque pelo nome ou por um apelido, como "reactjs".</p>

      {r.tecnologias.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tecnologias escolhidas">
          {r.tecnologias.map((t) => (
            <li key={t}>
              <button
                type="button"
                onClick={() => alternar(t)}
                className="inline-flex items-center gap-1.5 rounded-full bg-marca-noite px-3 py-1 text-sm text-white outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
                aria-label={`Tirar ${t}`}
              >
                {t}
                <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar tecnologia"
          aria-label="Buscar tecnologia"
          className="pl-9"
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (achadas[0]) alternar(achadas[0].nome);
            else if (podeUsarTermo) alternar(termo);
            setBusca("");
          }}
        />
      </div>

      <ul className="mt-3 flex max-h-40 flex-wrap gap-2 overflow-y-auto" aria-label="Tecnologias do catálogo">
        {achadas.map((t) => (
          <li key={t.nome}>
            <button
              type="button"
              onClick={() => (alternar(t.nome), setBusca(""))}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm outline-none hover:border-marca-cobre focus-visible:ring-2 focus-visible:ring-marca-cobre"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              {t.nome}
            </button>
          </li>
        ))}
        {podeUsarTermo && (
          <li>
            <button
              type="button"
              onClick={() => (alternar(termo), setBusca(""))}
              className="inline-flex items-center gap-1 rounded-full border border-dashed px-3 py-1 text-sm outline-none hover:border-marca-cobre focus-visible:ring-2 focus-visible:ring-marca-cobre"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              Usar "{termo}"
            </button>
          </li>
        )}
      </ul>
    </fieldset>
  );
}

function PerguntaDificuldade({ r, mudar }: { r: Respostas; mudar: (p: Partial<Respostas>) => void }) {
  return (
    <fieldset>
      <legend className="font-subtitulo text-lg">Como foi fazer este card?</legend>
      <p className="mt-1 text-sm text-muted-foreground">De 1 a 5. Você pode mudar enquanto o card anda. Dificuldade nunca pesa contra você: ela ajuda a montar a sua trilha.</p>
      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Dificuldade">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={r.dificuldade === n}
            onClick={() => mudar({ dificuldade: n })}
            className={cn(OPCAO, r.dificuldade === n && OPCAO_MARCADA)}
          >
            <Marcador marcado={r.dificuldade === n} />
            <span className="w-4 font-semibold">{n}</span>
            <span>{FRASES_DIFICULDADE[n]}</span>
          </button>
        ))}
      </div>
      {(r.dificuldade ?? 0) >= 4 && (
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="texto-dificuldade">O que foi mais difícil? <span className="font-normal text-muted-foreground">(opcional)</span></Label>
          <Textarea
            id="texto-dificuldade"
            value={r.textoDificuldade}
            onChange={(e) => mudar({ textoDificuldade: e.target.value.slice(0, 300) })}
            placeholder="Ex.: configurar os volumes do compose"
            rows={2}
          />
          <p className="text-xs text-muted-foreground">Fica guardado só o tema, para sugerir uma rota na sua trilha. O texto não é guardado.</p>
        </div>
      )}
    </fieldset>
  );
}

function PerguntaBarreira({ r, mudar }: { r: Respostas; mudar: (p: Partial<Respostas>) => void }) {
  return (
    <fieldset>
      <legend className="font-subtitulo text-lg">Alguma barreira de fora do time travou o card?</legend>
      <p className="mt-1 text-sm text-muted-foreground">
        Barreira é um obstáculo da empresa ou da infraestrutura, como um acesso que não chega. Não é falta de conhecimento: isso já entrou na dificuldade. Marque assim que acontecer; quem resolve é a empresa.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Barreira">
        {BARREIRAS.map((b) => (
          <button
            key={b.valor}
            type="button"
            role="radio"
            aria-checked={r.impedimento === b.valor}
            onClick={() => mudar({ impedimento: b.valor })}
            className={cn(OPCAO, r.impedimento === b.valor && OPCAO_MARCADA)}
          >
            <Marcador marcado={r.impedimento === b.valor} />
            <span>{b.rotulo}</span>
          </button>
        ))}
      </div>
      {r.impedimento === "outro" && (
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="barreira-outro">Qual foi a barreira?</Label>
          <Input id="barreira-outro" value={r.impedimentoOutro} onChange={(e) => mudar({ impedimentoOutro: e.target.value.slice(0, 120) })} />
        </div>
      )}
    </fieldset>
  );
}

function PerguntaAjuda({ r, mudar }: { r: Respostas; mudar: (p: Partial<Respostas>) => void }) {
  const colegas = useColegas();
  const alternar = (id: string) => mudar({ ajudas: r.ajudas.includes(id) ? r.ajudas.filter((a) => a !== id) : [...r.ajudas, id] });
  return (
    <fieldset>
      <legend className="font-subtitulo text-lg">Alguém te ajudou?</legend>
      <p className="mt-1 text-sm text-muted-foreground">Quem ajudou ganha uma conquista de colaboração. Se ninguém ajudou, é só salvar.</p>
      {colegas.isLoading ? (
        <p className="mt-4 text-sm text-muted-foreground">Carregando o time...</p>
      ) : (colegas.data ?? []).length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nenhum colega no seu time por enquanto.</p>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2" role="group" aria-label="Colegas que ajudaram">
          {(colegas.data ?? []).map((c) => (
            <button
              key={c.id}
              type="button"
              role="checkbox"
              aria-checked={r.ajudas.includes(c.id)}
              onClick={() => alternar(c.id)}
              className={cn(OPCAO, r.ajudas.includes(c.id) && OPCAO_MARCADA)}
            >
              <Marcador marcado={r.ajudas.includes(c.id)} redondo={false} />
              <span>{c.nome}</span>
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}

export function FluxoRegistro({ card, aoFechar }: { card: MeuCard; aoFechar: () => void }) {
  const [passo, setPasso] = useState(0);
  const [r, setR] = useState<Respostas>(() => respostasIniciais(card));
  const [mensagem, setMensagem] = useState<string | null>(null);
  const registrar = useRegistrarCard();
  const avisar = useAvisoDeErro();
  const mudar = (p: Partial<Respostas>) => setR((atual) => ({ ...atual, ...p }));

  const podeSeguir = [
    r.tecnologias.length > 0,
    r.dificuldade !== null,
    r.impedimento !== "outro" || r.impedimentoOutro.trim().length > 0,
    true,
  ][passo];
  const ultimo = passo === PERGUNTAS.length - 1;

  const salvar = () =>
    registrar.mutate(
      {
        cardId: card.id,
        tecnologias: r.tecnologias,
        dificuldade: r.dificuldade!,
        textoDificuldade: r.textoDificuldade,
        impedimento: r.impedimento,
        impedimentoOutro: r.impedimentoOutro,
        ajudas: r.ajudas,
      },
      { onSuccess: (res) => setMensagem(res.mensagem), onError: (erro) => avisar("Não foi possível salvar o registro", erro) },
    );

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && !registrar.isPending && aoFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 text-left">
            <a
              href={card.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              aria-label={`Abrir o card ${card.chave} no Jira`}
            >
              {card.chave}
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </a>
            <span className="font-subtitulo text-base font-normal">{card.titulo}</span>
          </DialogTitle>
          <DialogDescription className="sr-only">Registro do card em quatro perguntas.</DialogDescription>
        </DialogHeader>

        {mensagem ? (
          <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-marca-cobre text-marca-preto">
              <Sparkles className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <p className="max-w-sm text-base">{mensagem}</p>
            <Button onClick={aoFechar}>Fechar</Button>
          </div>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{PERGUNTAS[passo]}</span>
                <span>
                  {passo + 1} de {PERGUNTAS.length}
                </span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Progresso do registro"
                aria-valuemin={1}
                aria-valuemax={PERGUNTAS.length}
                aria-valuenow={passo + 1}
              >
                <div
                  className="h-full origin-left rounded-full bg-marca-cobre transition-transform duration-300 motion-reduce:transition-none"
                  style={{ transform: `scaleX(${(passo + 1) / PERGUNTAS.length})` }}
                />
              </div>
            </div>

            <div className="py-2">
              {passo === 0 && <PerguntaTecnologias r={r} mudar={mudar} />}
              {passo === 1 && <PerguntaDificuldade r={r} mudar={mudar} />}
              {passo === 2 && <PerguntaBarreira r={r} mudar={mudar} />}
              {passo === 3 && <PerguntaAjuda r={r} mudar={mudar} />}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button variant="ghost" className="gap-2" disabled={passo === 0 || registrar.isPending} onClick={() => setPasso((p) => p - 1)}>
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Voltar
              </Button>
              {ultimo ? (
                <Button variant="destaque" className="gap-2" disabled={registrar.isPending} onClick={salvar}>
                  {registrar.isPending ? "Salvando..." : "Salvar registro"}
                </Button>
              ) : (
                <Button className="gap-2" disabled={!podeSeguir} onClick={() => setPasso((p) => p + 1)}>
                  Continuar
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
