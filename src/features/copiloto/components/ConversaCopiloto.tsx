// Conversa com o copiloto num pop-up grande. O histórico vive só no estado
// deste componente: fechar o pop-up o desmonta e apaga a conversa. Ao backend
// vão no máximo as 3 últimas trocas (RF24: a conversa não é guardada).

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, RotateCcw, Satellite, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CarregandoOrbita } from "@/shared/ui/CarregandoOrbita";
import { perguntar, type RespostaCopiloto } from "../api";
import { trocasParaEnviar } from "../copiloto";
import { CampoPergunta } from "./CampoPergunta";

interface Mensagem {
  pergunta: string;
  resposta?: RespostaCopiloto;
}

function textoDaResposta(r: RespostaCopiloto): string {
  return r.afirmacoes.map((a) => a.texto).join(" ");
}

function Resposta({ resposta }: { resposta: RespostaCopiloto }) {
  return (
    <div className="max-w-[85%] space-y-3 rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-marca-preto">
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
                    <li key={l.rotulo}>
                      <a href={l.url!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-marca-azul underline-offset-2 hover:underline">
                        {l.rotulo}
                        <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                {[...pessoas].map(([id, nome]) => (
                  <li key={id}>
                    <Link
                      to={`/lider/time/${id}`}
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

export function ConversaCopiloto({ perguntaInicial, aoFechar }: { perguntaInicial: string; aoFechar: () => void }) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  const iniciou = useRef(false);

  const enviar = async (pergunta: string, anteriores: Mensagem[]) => {
    setErro(null);
    setCarregando(true);
    setMensagens([...anteriores, { pergunta }]);
    const historico = trocasParaEnviar(
      anteriores.filter((m) => m.resposta).map((m) => ({ pergunta: m.pergunta, resposta: textoDaResposta(m.resposta!) })),
    );
    try {
      const resposta = await perguntar(pergunta, historico);
      setMensagens([...anteriores, { pergunta, resposta }]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "O copiloto não respondeu. Tente de novo.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (iniciou.current) return;
    iniciou.current = true;
    void enviar(perguntaInicial, []);
  }, [perguntaInicial]);

  useEffect(() => {
    fim.current?.scrollIntoView?.({ block: "end" });
  }, [mensagens, carregando]);

  const respondidas = mensagens.filter((m) => m.resposta);
  const pendente = mensagens.find((m) => !m.resposta);

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent
        data-perfil="lider"
        className="flex h-[85vh] w-[90vw] max-w-[960px] flex-col gap-0 border-white/10 bg-marca-noite p-0 text-white motion-reduce:animate-none [&>button]:text-white"
      >
        <header className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
          <Satellite className="h-5 w-5 text-marca-cobre" strokeWidth={1.5} aria-hidden="true" />
          <DialogTitle className="font-subtitulo text-lg font-normal">Copiloto</DialogTitle>
          <DialogDescription className="sr-only">Conversa com o copiloto sobre o seu time. A conversa não é guardada.</DialogDescription>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6" aria-live="polite">
          {mensagens.map((m, i) => (
            <div key={i} className="space-y-3">
              <div className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-marca-azul px-4 py-3 text-sm">{m.pergunta}</p>
              </div>
              {m.resposta && <Resposta resposta={m.resposta} />}
            </div>
          ))}
          {carregando && <CarregandoOrbita texto="Consultando os dados do time..." className="items-start py-2 [&_span]:text-marca-nevoa" />}
          {erro && pendente && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 px-4 py-3 text-sm">
              <span>{erro}</span>
              <Button size="sm" variant="destaque" className="gap-2" onClick={() => void enviar(pendente.pergunta, respondidas)}>
                <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Tentar de novo
              </Button>
            </div>
          )}
          <div ref={fim} />
        </div>

        <footer className="border-t border-white/10 px-6 py-4">
          <CampoPergunta autoFoco desativado={carregando} aoEnviar={(p) => void enviar(p, respondidas)} />
          <p className="mt-2 text-center text-xs text-marca-nevoa">A conversa não é guardada.</p>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
