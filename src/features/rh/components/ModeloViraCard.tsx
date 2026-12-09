// Animação da aprovação do modelo de cargo: as competências convergem e o
// modelo vira o card da galeria de aprovados, com um ponto de luz que acende.
// Leveza (docs/identidade-visual.md): cada etapa com até 300 ms, só transform
// e opacity; com "reduzir movimento", o card aparece pronto, sem animação.

import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export interface ModeloAprovado {
  cargo: string;
  versao: number;
  competencias: string[];
  cbo: string | null;
}

// Posições de partida das competências, em volta do centro (px).
const POSICOES = [
  [-130, -90], [120, -100], [-150, 20], [150, 30], [-90, 110], [100, 115], [0, -130], [0, 130],
];

interface Props {
  modelo: ModeloAprovado | null;
  aoVerAprovados: () => void;
  aoFechar: () => void;
}

export function ModeloViraCard({ modelo, aoVerAprovados, aoFechar }: Props) {
  return (
    <Dialog open={!!modelo} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent className="max-w-md overflow-hidden border-0 bg-background p-0 sm:rounded-3xl">
        {modelo && (
          <>
            <div className="relative flex h-80 items-center justify-center overflow-hidden bg-marca-noite">
              {/* 1. As competências do modelo convergem para o centro. */}
              {modelo.competencias.slice(0, POSICOES.length).map((nome, i) => (
                <span
                  key={nome}
                  aria-hidden="true"
                  className="absolute max-w-[9rem] truncate rounded-full bg-white/10 px-3 py-1 text-xs text-marca-nevoa animate-convergir motion-reduce:hidden"
                  style={
                    {
                      "--dx": `${POSICOES[i][0]}px`,
                      "--dy": `${POSICOES[i][1]}px`,
                      animationDelay: `${120 + i * 25}ms`,
                    } as React.CSSProperties
                  }
                >
                  {nome}
                </span>
              ))}

              {/* 2. O modelo vira o card de aprovado. */}
              <article
                className="relative w-60 overflow-hidden rounded-2xl bg-card text-left shadow-xl animate-virar-card motion-reduce:animate-none"
                style={{ animationDelay: "480ms" }}
              >
                <header className="bg-marca-noite px-5 py-4 text-white ring-1 ring-white/10">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-marca-nevoa">
                    <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    Aprovado · versão {modelo.versao}
                  </p>
                  <p className="mt-1.5 font-subtitulo text-lg leading-tight">{modelo.cargo}</p>
                </header>
                <div className="space-y-1 px-5 py-4">
                  <p className="text-2xl font-semibold text-foreground">{modelo.competencias.length}</p>
                  <p className="text-xs text-muted-foreground">competências{modelo.cbo ? ` · CBO ${modelo.cbo}` : ""}</p>
                </div>
                {/* 3. Ponto de luz que acende. */}
                <span
                  aria-hidden="true"
                  className="absolute right-4 top-4 h-3 w-3 rounded-full bg-marca-cobre shadow-[0_0_12px_2px_rgba(224,159,125,0.7)] animate-acender motion-reduce:animate-none"
                  style={{ animationDelay: "800ms" }}
                />
              </article>
            </div>

            {/* 4. Mensagem e próximos passos. */}
            <div className="space-y-4 p-6 text-center animate-surgir motion-reduce:animate-none" style={{ animationDelay: "950ms" }}>
              <div>
                <DialogTitle className="text-xl">Modelo aprovado</DialogTitle>
                <DialogDescription className="mt-2">
                  {modelo.cargo} agora está na galeria de aprovados. Os líderes já podem cadastrar liderados neste cargo.
                </DialogDescription>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button onClick={aoVerAprovados}>Ver aprovados</Button>
                <Button variant="outline" onClick={aoFechar}>Ficar no modelo</Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
