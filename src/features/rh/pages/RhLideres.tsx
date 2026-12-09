// Passo 4 do RH (RI06): convite dos líderes técnicos. Desenho de "diretório":
// formulário de convite à esquerda e as pessoas convidadas à direita.

import { useState, type FormEvent } from "react";
import { UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { SenhaTemporariaDialog, type ContaCriada } from "@/shared/ui/SenhaTemporariaDialog";
import { JornadaRh, TituloPasso } from "../components/JornadaRh";
import { useConvidarLider, useLideres } from "../hooks";

const iniciais = (nome: string) =>
  nome.split(" ").filter(Boolean).slice(0, 2).map((parte) => parte[0]).join("").toUpperCase();

export default function RhLideres() {
  const avisar = useAvisoDeErro();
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
        onError: (erro) => avisar("Não foi possível convidar", erro),
      },
    );
  };

  return (
    <JornadaRh passo="lideres">
      <TituloPasso
        icone={UserPlus}
        titulo="Líderes técnicos"
        descricao="Cada líder recebe uma senha temporária, troca no primeiro acesso, cria o próprio time e cadastra os liderados."
        className="mb-8"
      />
      <div className="grid gap-10 lg:grid-cols-[22rem_1fr]">
        <aside aria-labelledby="titulo-convite" className="h-fit rounded-2xl border bg-card p-6 lg:sticky lg:top-6">
          <h2 id="titulo-convite" className="font-subtitulo text-lg">Convidar líder</h2>

          <form onSubmit={enviar} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="lider-nome">Nome</Label>
              <Input
                id="lider-nome"
                required
                autoComplete="name"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lider-email">E-mail de trabalho</Label>
              <Input
                id="lider-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lider-jira">Usuário no Jira <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input
                id="lider-jira"
                value={usuarioJira}
                onChange={(e) => setUsuarioJira(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={convidar.isPending}
              variant="destaque"
              className="w-full gap-2"
            >
              <UserPlus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {convidar.isPending ? "Convidando..." : "Convidar líder"}
            </Button>
          </form>
        </aside>

        <section aria-labelledby="titulo-convidados">
          <div className="mb-6 flex items-center gap-3">
            <Users className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h2 id="titulo-convidados" className="font-subtitulo text-xl">Convidados</h2>
            {(lideres.data?.length ?? 0) > 0 && (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{lideres.data!.length}</span>
            )}
          </div>
          <Consulta consulta={lideres}>
            {(lista) =>
              lista.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center">
                  <Users className="h-10 w-10 text-muted-foreground" strokeWidth={1} aria-hidden="true" />
                  <p className="font-medium">Nenhum líder convidado ainda</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Convide os líderes depois que os modelos de cargo estiverem aprovados: eles escolhem o cargo de cada liderado.
                  </p>
                </div>
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {lista.map((lider) => (
                    <li key={lider.id} className="flex flex-col items-center rounded-3xl border bg-card p-6 text-center">
                      <span
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-marca-noite text-lg font-semibold text-white"
                        aria-hidden="true"
                      >
                        {iniciais(lider.nome)}
                      </span>
                      <p className="mt-4 font-medium">{lider.nome}</p>
                      <p className="mt-0.5 max-w-full truncate text-xs text-muted-foreground">{lider.email}</p>
                      <span
                        className={
                          lider.primeiro_acesso
                            ? "mt-4 rounded-full border px-3 py-1 text-xs text-muted-foreground"
                            : "mt-4 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"
                        }
                      >
                        {lider.primeiro_acesso ? "Aguardando primeiro acesso" : "Ativo"}
                      </span>
                    </li>
                  ))}
                </ul>
              )
            }
          </Consulta>
        </section>
      </div>

      <SenhaTemporariaDialog conta={contaCriada} aoFechar={() => setContaCriada(null)} />
    </JornadaRh>
  );
}
