// Assistente do time no primeiro acesso do líder (RI08): nome do time e a
// chave do projeto no Jira, com teste de conexão.

import { useState, type FormEvent } from "react";
import { Orbit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { mensagemDeErro } from "@/shared/lib/erros";
import { useCriarTime, useTestarJira } from "../hooks";

export function CriarTimeCard() {
  const { pessoa, empresa } = useAuth();
  const { toast } = useToast();
  const criar = useCriarTime();
  const testar = useTestarJira();
  const [nome, setNome] = useState("");
  const [projeto, setProjeto] = useState("");

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    criar.mutate(
      { empresaId: empresa?.id ?? "", liderId: pessoa?.id ?? "", nome: nome.trim(), projeto: projeto.trim().toUpperCase() },
      {
        onSuccess: () => {
          toast({ title: "Time criado", description: "Agora cadastre seus liderados." });
          if (projeto.trim()) {
            testar.mutate(projeto.trim(), {
              onSuccess: ({ ok, mensagem }) => toast({ variant: ok ? "default" : "destructive", title: "Conexão com o Jira", description: mensagem }),
            });
          }
        },
        onError: (erro) => toast({ variant: "destructive", title: "Não foi possível criar o time", description: mensagemDeErro(erro) }),
      },
    );
  };

  return (
    <Card className="mx-auto max-w-xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <Orbit className="h-8 w-8 text-primary" strokeWidth={1.5} aria-hidden="true" />
        <div>
          <h2 className="text-lg font-medium">Crie o seu time</h2>
          <p className="text-sm text-muted-foreground">Os liderados vão orbitar este time. O quadro do Jira é de onde vêm as evidências.</p>
        </div>
      </div>
      <form onSubmit={enviar} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="time-nome">Nome do time</Label>
          <Input id="time-nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="time-projeto">Chave do projeto no Jira (opcional)</Label>
          <Input id="time-projeto" placeholder="Ex.: ORB" value={projeto} onChange={(e) => setProjeto(e.target.value)} />
          <p className="text-xs text-muted-foreground">É o prefixo dos cards, como ORB em ORB-123. Dá para informar depois.</p>
        </div>
        <Button type="submit" disabled={criar.isPending} className="w-full">
          {criar.isPending ? "Criando..." : "Criar time"}
        </Button>
      </form>
    </Card>
  );
}
