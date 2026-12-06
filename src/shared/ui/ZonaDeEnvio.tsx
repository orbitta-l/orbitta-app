// Área de arrastar e soltar arquivos, acessível pelo teclado (Enter ou Espaço abre a escolha).

import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  aceitar: string;
  dica: string;
  enviando: boolean;
  aoEscolher: (arquivos: File[]) => void;
}

export function ZonaDeEnvio({ aceitar, dica, enviando, aoEscolher }: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);

  const abrir = () => !enviando && entrada.current?.click();
  const soltar = (e: DragEvent) => {
    e.preventDefault();
    setArrastando(false);
    if (!enviando && e.dataTransfer.files.length) aoEscolher(Array.from(e.dataTransfer.files));
  };
  const teclado = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      abrir();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Enviar arquivos: arraste aqui ou pressione Enter para escolher"
      aria-busy={enviando}
      onClick={abrir}
      onKeyDown={teclado}
      onDragOver={(e) => {
        e.preventDefault();
        setArrastando(true);
      }}
      onDragLeave={() => setArrastando(false)}
      onDrop={soltar}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
        "outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre focus-visible:ring-offset-2",
        arrastando ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30",
        enviando && "cursor-wait opacity-70",
      )}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        {enviando ? (
          <Loader2 className="h-6 w-6 animate-spin" strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <Upload className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        )}
      </span>
      <div>
        <p className="font-medium text-foreground">{enviando ? "Enviando..." : "Escolha os arquivos ou arraste para cá"}</p>
        <p className="mt-1 text-sm text-muted-foreground">{dica}</p>
      </div>
      <input
        ref={entrada}
        type="file"
        multiple
        accept={aceitar}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) aoEscolher(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
    </div>
  );
}
