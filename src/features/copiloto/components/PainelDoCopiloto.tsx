// Painel lateral do copiloto (RF24): abre pela bola do canto ou pelo campo do
// Início, à direita no computador e em tela cheia no celular. Sem conversa,
// mostra a saudação e as sugestões; com conversa, as bolhas com os links das
// fontes. Esc fecha e o foco volta para onde estava.

import { useEffect, useRef } from "react";
import { SquarePen, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { SUGESTOES, saudacao } from "../copiloto";
import { useCopiloto } from "../CopilotoProvider";
import { CampoPergunta } from "./CampoPergunta";
import { MensagensDoCopiloto } from "./MensagensDoCopiloto";
import { SimboloDoCopiloto } from "./BolaDoCopiloto";

const BOTAO_DO_TOPO =
  "flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-marca-nevoa outline-none transition-colors duration-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-marca-cobre disabled:opacity-40";

export function PainelDoCopiloto() {
  const { pessoa } = useAuth();
  const { aberto, fechar, mensagens, carregando, erro, enviar, tentarDeNovo, novaConversa } = useCopiloto();
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView?.({ block: "end" });
  }, [mensagens, carregando]);

  return (
    <Sheet open={aberto} onOpenChange={(a) => !a && fechar()}>
      <SheetContent
        side="right"
        data-perfil="lider"
        className="flex w-full flex-col gap-0 border-white/10 bg-marca-noite p-0 text-white sm:max-w-md [&>button]:hidden"
      >
        <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <SimboloDoCopiloto className="h-9 w-9 shrink-0 ring-1 ring-white/20" />
          <div className="min-w-0 flex-1">
            <SheetTitle className="font-subtitulo text-lg font-normal leading-tight text-white">Copiloto</SheetTitle>
            <SheetDescription className="truncate text-xs text-marca-nevoa">Responde só com os dados do seu time</SheetDescription>
          </div>
          <button type="button" onClick={novaConversa} disabled={mensagens.length === 0} aria-label="Nova conversa" className={BOTAO_DO_TOPO}>
            <SquarePen className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden sm:inline">Nova conversa</span>
          </button>
          <SheetClose className={BOTAO_DO_TOPO} aria-label="Fechar o copiloto">
            <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </SheetClose>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-5">
          {mensagens.length === 0 ? (
            <div>
              <p className="font-subtitulo text-xl">{saudacao(new Date(), pessoa?.nome ?? "")}.</p>
              <p className="mt-1 text-sm text-marca-nevoa">Pergunte sobre o seu time ou comece por uma destas:</p>
              <ul className="mt-5 space-y-2" aria-label="Sugestões de pergunta">
                {SUGESTOES.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => enviar(s)}
                      className="w-full rounded-2xl border border-white/15 px-4 py-3 text-left text-sm text-white outline-none transition-colors duration-200 hover:border-marca-cobre hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-marca-cobre"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <MensagensDoCopiloto mensagens={mensagens} carregando={carregando} erro={erro} aoTentarDeNovo={tentarDeNovo} aoAbrirFicha={fechar} />
          )}
          <div ref={fim} />
        </div>

        <footer className="border-t border-white/10 px-4 py-3 sm:px-5">
          <CampoPergunta autoFoco desativado={carregando} aoEnviar={enviar} />
          <p className="mt-2 text-center text-xs text-marca-nevoa">A conversa não é guardada.</p>
        </footer>
      </SheetContent>
    </Sheet>
  );
}
