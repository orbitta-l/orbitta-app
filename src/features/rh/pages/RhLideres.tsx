// Passo 4 do RH (RI06): convite dos líderes técnicos.

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { SenhaTemporariaDialog, type ContaCriada } from "@/shared/ui/SenhaTemporariaDialog";
import { useConvidarLider, useLideres } from "../hooks";

export default function RhLideres() {
  const { toast } = useToast();
  const lideres = useLideres();
  const convidar = useConvidarLider();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [usuarioJira, setUsuarioJira] = useState("");
  const [contaCriada, setContaCriada] = useState<ContaCriada | null>(null);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    convidar.mutate(
      { nome: nome.trim(), email: email.trim(), usuario_jira: usuarioJira.trim() || undefined },
      {
        onSuccess: ({ senha_temporaria }) => {
          setContaCriada({ nome: nome.trim(), email: email.trim().toLowerCase(), senha: senha_temporaria });
          setNome("");
          setEmail("");
          setUsuarioJira("");
        },
        onError: (erro) => toast({ variant: "destructive", title: "Não foi possível convidar", description: mensagemDeErro(erro) }),
      },
    );
  };

  return (
    <div className="mx-auto max-w-4xl p-6">
      <CabecalhoPagina
        titulo="Líderes técnicos"
        descricao="O líder recebe uma senha temporária, troca no primeiro acesso, cria o próprio time e cadastra os liderados."
      />

      <Card className="mb-8 p-5">
        <form onSubmit={enviar} className="grid gap-4 md:grid-cols-4 md:items-end">
          <div className="space-y-1">
            <Label htmlFor="lider-nome">Nome</Label>
            <Input id="lider-nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="lider-email">E-mail</Label>
            <Input id="lider-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="lider-jira">Usuário no Jira (opcional)</Label>
            <Input id="lider-jira" value={usuarioJira} onChange={(e) => setUsuarioJira(e.target.value)} />
          </div>
          <Button type="submit" disabled={convidar.isPending} className="gap-2">
            <UserPlus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {convidar.isPending ? "Convidando..." : "Convidar líder"}
          </Button>
        </form>
      </Card>

      <Consulta consulta={lideres}>
        {(lista) =>
          lista.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">Nenhum líder convidado ainda.</Card>
          ) : (
            <ul className="space-y-2">
              {lista.map((lider) => (
                <li key={lider.id}>
                  <Card className="flex items-center justify-between gap-4 p-4">
                    <div>
                      <p className="text-sm font-medium">{lider.nome}</p>
                      <p className="text-xs text-muted-foreground">{lider.email}</p>
                    </div>
                    <Badge variant={lider.primeiro_acesso ? "secondary" : "default"}>
                      {lider.primeiro_acesso ? "Aguardando primeiro acesso" : "Ativo"}
                    </Badge>
                  </Card>
                </li>
              ))}
            </ul>
          )
        }
      </Consulta>

      <SenhaTemporariaDialog conta={contaCriada} aoFechar={() => setContaCriada(null)} />
    </div>
  );
}
