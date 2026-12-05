// Entrada do liderado no esquema novo. A autoavaliação guiada chega no fluxo
// de primeira avaliação (docs/plano-implementacao.md, seção 6).

import { Sparkle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoPagina } from "@/shared/ui/Pagina";

export default function InicioLiderado() {
  const { pessoa } = useAuth();
  return (
    <div className="mx-auto max-w-3xl p-6">
      <CabecalhoPagina titulo={`Olá, ${pessoa?.nome.split(" ")[0] ?? ""}`} />
      <Card className="flex flex-col items-center gap-3 p-10 text-center">
        <Sparkle className="h-8 w-8 text-primary" strokeWidth={1.5} aria-hidden="true" />
        <p className="font-medium">As primeiras conquistas acendem aqui.</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Em breve você vai responder uma autoavaliação curta, com situações do dia a dia do seu cargo. É o primeiro passo da sua trilha.
        </p>
      </Card>
    </div>
  );
}
