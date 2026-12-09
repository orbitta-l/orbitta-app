// Bolhas da conversa com o copiloto: a pergunta à direita e a resposta à
// esquerda, com os links das fontes (card no quadro e ficha do liderado).

import { Link } from "react-router-dom";
import { ExternalLink, RotateCcw, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CarregandoOrbita } from "@/shared/ui/CarregandoOrbita";
import type { RespostaCopiloto } from "../api";
import type { MensagemDoCopiloto } from "../CopilotoProvider";

function Resposta({ resposta, aoAbrirFicha }: { resposta: RespostaCopiloto; aoAbrirFicha?: () => void }) {
  return (
    <div className="max-w-[90%] space-y-3 rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-marca-preto">
      {resposta.afirmacoes.map((a, i) => {
        const pessoas = new Map(a.links.filter((l) => l.pessoaId).map((l) => [l.pessoaId!, l.rotulo.split(" · ")[0]]));
        return (
          <div key={i}>
            <p className="leading-relaxed">{a.texto}</p>
            {a.links.length > 0 && (
              <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {a.links
                  .filter((l) => l.url)
                  .map((l) => (
                    <li key={l.rotulo} className="min-w-0">
                      <a href={l.url!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-words text-marca-azul underline-offset-2 hover:underline">
                        {l.rotulo}
                        <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                {[...pessoas].map(([id, nome]) => (
                  <li key={id}>
                    <Link
                      to={`/lider/time/${id}`}
                      onClick={aoAbrirFicha}
                      aria-label={`Abrir a ficha de ${nome}`}
                      className="inline-flex items-center gap-1 text-marca-azul underline-offset-2 hover:underline"
                    >
                      <UserRound className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                      Ficha de {nome.split(" ")[0]}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function MensagensDoCopiloto({
  mensagens,
  carregando,
  erro,
  aoTentarDeNovo,
  aoAbrirFicha,
}: {
  mensagens: MensagemDoCopiloto[];
  carregando: boolean;
  erro: string | null;
  aoTentarDeNovo: () => void;
  aoAbrirFicha?: () => void;
}) {
  return (
    <div className="space-y-5" aria-live="polite">
      {mensagens.map((m, i) => (
        <div key={i} className="space-y-3">
          <div className="flex justify-end">
            <p className="max-w-[90%] rounded-2xl rounded-br-sm bg-marca-azul px-4 py-3 text-sm text-white">{m.pergunta}</p>
          </div>
          {m.resposta && <Resposta resposta={m.resposta} aoAbrirFicha={aoAbrirFicha} />}
        </div>
      ))}
      {carregando && <CarregandoOrbita texto="Consultando os dados do time..." className="items-start py-2 [&_span]:text-marca-nevoa" />}
      {erro && !carregando && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 px-4 py-3 text-sm">
          <span>{erro}</span>
          <Button size="sm" variant="destaque" className="gap-2" onClick={aoTentarDeNovo}>
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Tentar de novo
          </Button>
        </div>
      )}
    </div>
  );
}
