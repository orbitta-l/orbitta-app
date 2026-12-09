// Campo de pergunta ao copiloto, no estilo das IAs de conversa: Enter envia,
// Shift+Enter quebra a linha. Usado no Início e na conversa.

import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function CampoPergunta({
  aoEnviar,
  desativado = false,
  autoFoco = false,
  className,
}: {
  aoEnviar: (pergunta: string) => void;
  desativado?: boolean;
  autoFoco?: boolean;
  className?: string;
}) {
  const [valor, setValor] = useState("");
  const enviar = () => {
    const pergunta = valor.trim();
    if (!pergunta || desativado) return;
    aoEnviar(pergunta);
    setValor("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
      className={cn(
        "flex min-h-14 items-end gap-2 rounded-2xl border border-marca-nevoa/20 bg-white/[0.06] p-2 pl-4 focus-within:border-marca-cobre",
        className,
      )}
    >
      <textarea
        value={valor}
        onChange={(e) => setValor(e.target.value.slice(0, 500))}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            enviar();
          }
        }}
        rows={1}
        autoFocus={autoFoco}
        aria-label="Pergunta ao copiloto"
        placeholder="Quem pode ajudar em testes?"
        className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2 text-base text-white outline-none placeholder:text-marca-nevoa/70 [field-sizing:content]"
      />
      <button
        type="submit"
        disabled={desativado || !valor.trim()}
        aria-label="Enviar pergunta"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-marca-cobre text-marca-preto outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40"
      >
        <ArrowUp className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </form>
  );
}
