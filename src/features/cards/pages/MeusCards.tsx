// Meus cards (RF04, ADR 0014): os cards do liderado no quadro, com o registro
// de cada um. Em andamento e a fazer: registrar e atualizar a dificuldade e a
// barreira enquanto o card anda. Concluídos: fechar o registro ou editar.
// Sem número de maturidade ou prontidão nesta tela.

import { useMemo, useState } from "react";
import { CircleCheck, CircleDashed, ExternalLink, PencilLine, SquareKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { type MeuCard, resumoDoRegistro, seloDoCard, separarCards } from "../cards";
import { useColegas, useMeusCards } from "../hooks";
import { FluxoRegistro } from "../components/FluxoRegistro";

function CartaoDoCard({ card, nomes, aoRegistrar }: { card: MeuCard; nomes: Map<string, string>; aoRegistrar: () => void }) {
  const concluido = card.status === "concluido";
  const pendente = concluido && !card.registro;
  const selo = seloDoCard(card);
  const resumo = card.registro ? resumoDoRegistro(card.registro, nomes) : null;

  return (
    <li className={cn("rounded-2xl border bg-card p-5", pendente && "border-marca-cobre/70 bg-marca-cobre/5")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <a
            href={card.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            aria-label={`${card.chave}, abrir no Jira`}
          >
            {card.chave}
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </a>
          <p className="mt-1 font-medium leading-snug">{card.titulo}</p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
            card.registro ? "bg-marca-noite text-white" : "border text-muted-foreground",
          )}
        >
          {card.registro ? (
            <CircleCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <CircleDashed className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          )}
          {selo}
        </span>
      </div>

      {resumo && (
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Tecnologias</dt>
            <dd>{resumo.tecnologias}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Dificuldade</dt>
            <dd>{resumo.dificuldade}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Barreira</dt>
            <dd>{resumo.barreira}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Ajuda</dt>
            <dd>{resumo.ajuda}</dd>
          </div>
        </dl>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {pendente ? (
          <Button size="sm" variant="destaque" onClick={aoRegistrar}>
            Fechar registro
          </Button>
        ) : card.registro ? (
          <Button size="sm" variant="outline" className="gap-2" onClick={aoRegistrar}>
            <PencilLine className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {concluido ? "Editar" : "Atualizar"}
          </Button>
        ) : (
          <Button size="sm" onClick={aoRegistrar}>
            Registrar
          </Button>
        )}
        {pendente && <p className="text-xs text-muted-foreground">Card concluído. Em menos de um minuto ele vira conquista.</p>}
      </div>
    </li>
  );
}

function Lista({ titulo, descricao, cards, vazio, nomes, aoRegistrar }: {
  titulo: string;
  descricao: string;
  cards: MeuCard[];
  vazio: string;
  nomes: Map<string, string>;
  aoRegistrar: (c: MeuCard) => void;
}) {
  return (
    <section aria-label={titulo}>
      <h2 className="font-subtitulo text-xl">{titulo}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>
      {cards.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{vazio}</p>
      ) : (
        <ul className="mt-4 grid gap-3 lg:grid-cols-2">
          {cards.map((c) => (
            <CartaoDoCard key={c.id} card={c} nomes={nomes} aoRegistrar={() => aoRegistrar(c)} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MeusCards() {
  const consulta = useMeusCards();
  const colegas = useColegas();
  const [aberto, setAberto] = useState<MeuCard | null>(null);
  const nomes = useMemo(() => new Map((colegas.data ?? []).map((c) => [c.id, c.nome])), [colegas.data]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <CabecalhoPagina
        titulo="Meus cards"
        descricao="Conte como foi cada card em menos de um minuto: tecnologias, dificuldade, barreira e ajuda. Cada registro vira evidência, com link para o card."
      />
      <Consulta consulta={consulta}>
        {(cards) => {
          if (!cards.length) {
            return (
              <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center">
                <SquareKanban className="h-10 w-10 text-muted-foreground" strokeWidth={1} aria-hidden="true" />
                <p className="font-medium">Nenhum card seu por enquanto</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Os cards em que você é responsável no Jira aparecem aqui depois que o seu líder sincroniza o quadro.
                </p>
              </div>
            );
          }
          const { emAndamento, concluidos } = separarCards(cards);
          return (
            <div className="space-y-12">
              <Lista
                titulo="Em andamento e a fazer"
                descricao="Registre quando quiser. A dificuldade pode mudar enquanto o card anda, e a barreira pode ser marcada assim que acontecer."
                cards={emAndamento}
                vazio="Nenhum card em andamento."
                nomes={nomes}
                aoRegistrar={setAberto}
              />
              <Lista
                titulo="Concluídos"
                descricao="Feche o registro dos cards concluídos: é o que comprova as etapas da sua trilha."
                cards={concluidos}
                vazio="Nenhum card concluído ainda."
                nomes={nomes}
                aoRegistrar={setAberto}
              />
            </div>
          );
        }}
      </Consulta>
      {aberto && <FluxoRegistro key={aberto.id} card={aberto} aoFechar={() => setAberto(null)} />}
    </div>
  );
}
