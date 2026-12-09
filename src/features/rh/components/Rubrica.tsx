// Peças comuns da escada e dos perfis: o seletor de peso de 1 a 4 e a rubrica
// M1 a M4, editável enquanto a camada é rascunho.

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { NIVEIS, type NivelM, type PesoEscada, type Rubrica } from "../api";

export const ROTULO_PESO: Record<PesoEscada, string> = {
  1: "complementar",
  2: "importante",
  3: "muito importante",
  4: "essencial",
};

/** Quatro barrinhas: quantas cheias = o peso. */
export function BarrasDePeso({ peso, className }: { peso: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-end gap-0.5", className)} aria-label={`Peso ${peso} de 4`} role="img">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={cn("w-1 rounded-sm", n <= peso ? "bg-primary" : "bg-muted")}
          style={{ height: `${4 + n * 3}px` }}
        />
      ))}
    </span>
  );
}

export function SeletorDePeso({
  valor,
  aoMudar,
  desabilitado,
}: {
  valor: PesoEscada;
  aoMudar: (peso: PesoEscada) => void;
  desabilitado?: boolean;
}) {
  return (
    <div className="inline-flex rounded-lg border p-0.5" role="radiogroup" aria-label="Peso">
      {([1, 2, 3, 4] as PesoEscada[]).map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={valor === p}
          title={ROTULO_PESO[p]}
          disabled={desabilitado}
          onClick={() => aoMudar(p)}
          className={cn(
            "h-7 w-8 rounded-md text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
            valor === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
          )}
        >
          {p}
        </button>
      ))}
    </div>
  );
}

export function SeletorDeNivel({
  valor,
  aoMudar,
  desabilitado,
}: {
  valor: NivelM;
  aoMudar: (nivel: NivelM) => void;
  desabilitado?: boolean;
}) {
  return (
    <div className="inline-flex rounded-lg border p-0.5" role="radiogroup" aria-label="Nível esperado">
      {NIVEIS.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={valor === n}
          disabled={desabilitado}
          onClick={() => aoMudar(n)}
          className={cn(
            "h-7 w-9 rounded-md text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-cobre",
            valor === n ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
          )}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

/** Rubrica M1 a M4. Em rascunho, cada nível salva ao sair do campo. */
export function RubricaM({
  rubrica,
  editavel,
  aoSalvar,
}: {
  rubrica: Rubrica;
  editavel: boolean;
  aoSalvar: (rubrica: Rubrica) => void;
}) {
  const [rascunho, setRascunho] = useState<Rubrica>(rubrica);
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {NIVEIS.map((n) => (
        <div key={n} className="rounded-lg border bg-muted/20 p-3">
          <dt className="mb-1 text-xs font-semibold text-primary">{n}</dt>
          <dd>
            {editavel ? (
              <Textarea
                value={rascunho[n] ?? ""}
                rows={3}
                className="resize-y bg-card text-sm"
                aria-label={`Ação observável no nível ${n}`}
                onChange={(e) => setRascunho((r) => ({ ...r, [n]: e.target.value }))}
                onBlur={() => {
                  if ((rascunho[n] ?? "") !== (rubrica[n] ?? "")) aoSalvar(rascunho);
                }}
              />
            ) : (
              <p className="text-sm leading-relaxed">{rubrica[n] || <span className="text-muted-foreground">Sem texto.</span>}</p>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
