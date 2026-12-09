// Sino de notificações no cabeçalho (ADR 0015): contador de não lidas, lista,
// "marcar como lida" e link para a tela certa. Sem e-mail no MVP.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useMarcarComoLida, useNotificacoes } from "./hooks";

function quando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function SinoNotificacoes({ className, claro = false }: { className?: string; claro?: boolean }) {
  const { data } = useNotificacoes();
  const marcar = useMarcarComoLida();
  const [aberto, setAberto] = useState(false);
  const lista = data ?? [];
  const naoLidas = lista.filter((n) => !n.lida_em);
  const rotulo = naoLidas.length ? `Notificações, ${naoLidas.length} não ${naoLidas.length === 1 ? "lida" : "lidas"}` : "Notificações";

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger
        aria-label={rotulo}
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
          claro ? "text-tema-texto hover:bg-tema-texto/10" : "text-foreground hover:bg-muted",
          className,
        )}
      >
        <Bell className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        {naoLidas.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-marca-cobre px-1 text-[10px] font-semibold text-marca-preto" aria-hidden="true">
            {naoLidas.length > 9 ? "9+" : naoLidas.length}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="font-subtitulo text-base">Notificações</p>
          {naoLidas.length > 0 && (
            <button type="button" onClick={() => marcar.mutate(naoLidas.map((n) => n.id))} className="text-xs text-primary hover:underline">
              Marcar todas como lidas
            </button>
          )}
        </div>
        {lista.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nenhuma notificação por enquanto.</p>
        ) : (
          <ul className="max-h-96 divide-y overflow-y-auto">
            {lista.map((n) => {
              const conteudo = (
                <>
                  <span className="flex items-start gap-2">
                    {!n.lida_em && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-marca-cobre" aria-hidden="true" />}
                    <span className={cn("font-medium", n.lida_em && "text-muted-foreground")}>{n.titulo}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{n.texto}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">{quando(n.criada_em)}{n.lida_em ? "" : " · não lida"}</span>
                </>
              );
              const aoAbrir = () => {
                if (!n.lida_em) marcar.mutate([n.id]);
                setAberto(false);
              };
              return (
                <li key={n.id}>
                  {n.link ? (
                    <Link to={n.link} onClick={aoAbrir} className="block px-4 py-3 text-sm outline-none hover:bg-muted focus-visible:bg-muted">
                      {conteudo}
                    </Link>
                  ) : (
                    <button type="button" onClick={aoAbrir} className="block w-full px-4 py-3 text-left text-sm hover:bg-muted">
                      {conteudo}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
