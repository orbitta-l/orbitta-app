// Configurações do líder (/lider/configuracoes): nome do time e chave do
// projeto no Jira, com o teste de conexão (RF03). Só leitura no Jira.

import { useState, type FormEvent } from "react";
import { PlugZap, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { CriarTimeCard } from "../components/CriarTimeCard";
import { useAtualizarTime, useMeuTime, useTestarJira } from "../hooks";

function Formulario({ time }: { time: { id: string; nome: string; projeto_externo: string | null } }) {
  const [nome, setNome] = useState(time.nome);
  const [projeto, setProjeto] = useState(time.projeto_externo ?? "");
  const salvar = useAtualizarTime();
  const testar = useTestarJira();
  const avisar = useAvisoDeErro();
  const { toast } = useToast();

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate(
      { timeId: time.id, nome, projeto },
      { onSuccess: () => toast({ title: "Time salvo" }), onError: (erro) => avisar("Não foi possível salvar", erro) },
    );
  };

  return (
    <form onSubmit={enviar} className="max-w-xl space-y-5 rounded-2xl border bg-card p-6">
      <div className="space-y-1.5">
        <Label htmlFor="time-nome">Nome do time</Label>
        <Input id="time-nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="time-projeto">Chave do projeto no Jira</Label>
        <Input id="time-projeto" value={projeto} onChange={(e) => setProjeto(e.target.value)} placeholder="Ex.: VEGA" />
        <p className="text-xs text-muted-foreground">O ORBITTA só lê chave, título, responsável e status dos cards.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="gap-2" disabled={salvar.isPending || !nome.trim()}>
          <Save className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {salvar.isPending ? "Salvando..." : "Salvar"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          disabled={!projeto.trim() || testar.isPending}
          onClick={() =>
            testar.mutate(projeto.trim().toUpperCase(), {
              onSuccess: (r) => toast({ title: r.ok ? "Conexão com o Jira funcionando" : "Conexão com o Jira falhou", description: r.mensagem }),
              onError: (erro) => avisar("Não foi possível testar a conexão", erro),
            })
          }
        >
          <PlugZap className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {testar.isPending ? "Testando..." : "Testar conexão"}
        </Button>
      </div>
    </form>
  );
}

export default function ConfiguracoesLider() {
  const time = useMeuTime();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
      <CabecalhoPagina titulo="Configurações" descricao="O seu time e a ligação com o quadro do Jira." />
      <Consulta consulta={time}>{(t) => (t ? <Formulario time={t} /> : <CriarTimeCard />)}</Consulta>
    </div>
  );
}
