// Campo de pergunta ao copiloto, no estilo das IAs de conversa: Enter envia,
// Shift+Enter quebra a linha. Versão escura no painel do copiloto e clara no
// Início do líder (fundo branco, botão azul com seta branca).

import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function CampoPergunta({
  aoEnviar,
  desativado = false,
  autoFoco = false,
  variante = "escuro",
  className,
}: {
  aoEnviar: (pergunta: string) => void;
  desativado?: boolean;
  autoFoco?: boolean;
  variante?: "escuro" | "claro";
  className?: string;
}) {
  const [valor, setValor] = useState("");
  const claro = variante === "claro";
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
        "flex min-h-14 items-end gap-2 rounded-2xl border p-2 pl-4 focus-within:border-marca-cobre",
        claro ? "border-border bg-card shadow-sm" : "border-marca-nevoa/20 bg-white/[0.06]",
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
        className={cn(
          "max-h-40 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-base outline-none [field-sizing:content]",
          claro ? "text-card-foreground placeholder:text-muted-foreground" : "text-white placeholder:text-marca-nevoa/70",
        )}
      />
      <button
        type="submit"
        disabled={desativado || !valor.trim()}
        aria-label="Enviar pergunta"
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full outline-none transition-opacity disabled:opacity-40",
          claro ? "bg-primary text-primary-foreground focus-visible:ring-2 focus-visible:ring-marca-cobre" : "bg-marca-cobre text-marca-preto focus-visible:ring-2 focus-visible:ring-white",
        )}
      >
        <ArrowUp className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </form>
  );
}
