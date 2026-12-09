// Cadastro de liderado pelo líder (RI09): nome, e-mail, vínculo, cargo com
// modelo aprovado e usuário do Jira. Sem sexo e sem data de nascimento.

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import type { ContaCriada } from "@/shared/ui/SenhaTemporariaDialog";
import { useCargosAprovados, useCriarLiderado } from "../hooks";

const VAZIO = { nome: "", email: "", vinculo: "", cargo_id: "", categoria_id: "", usuario_jira: "" };
/** Valor do Select para "só a base comum" (o Select não aceita valor vazio). */
const SEM_PERFIL = "sem-perfil";

export function NovoLideradoDialog({ timeId, aoCriar }: { timeId: string; aoCriar: (conta: ContaCriada) => void }) {
  const { toast } = useToast();
  const avisar = useAvisoDeErro();
  const cargos = useCargosAprovados();
  const criar = useCriarLiderado(timeId);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState(VAZIO);
  const campo = (nome: keyof typeof VAZIO) => (valor: string) => setForm((f) => ({ ...f, [nome]: valor }));

  const semCargos = !cargos.isLoading && (cargos.data?.length ?? 0) === 0;
  const cargoEscolhido = cargos.data?.find((c) => c.id === form.cargo_id);
  const precisaPerfil = !!cargoEscolhido && cargoEscolhido.perfis.length > 0;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!form.vinculo || !form.cargo_id || (precisaPerfil && !form.categoria_id)) {
      toast({ variant: "destructive", title: "Faltam dados", description: "Escolha o vínculo, o cargo e o perfil técnico." });
      return;
    }
    criar.mutate(
      {
        time_id: timeId,
        nome: form.nome.trim(),
        email: form.email.trim(),
        vinculo: form.vinculo as "estagiario" | "efetivo",
        cargo_id: form.cargo_id,
        categoria_id: form.categoria_id && form.categoria_id !== SEM_PERFIL ? form.categoria_id : undefined,
        usuario_jira: form.usuario_jira.trim() || undefined,
      },
      {
        onSuccess: ({ senha_temporaria }) => {
          aoCriar({ nome: form.nome.trim(), email: form.email.trim().toLowerCase(), senha: senha_temporaria });
          setForm(VAZIO);
          setAberto(false);
        },
        onError: (erro) => avisar("Não foi possível cadastrar", erro),
      },
    );
  };

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Adicionar liderado
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar liderado</DialogTitle>
          <DialogDescription>
            O liderado recebe uma senha temporária, troca no primeiro acesso e responde a autoavaliação.
          </DialogDescription>
        </DialogHeader>

        {semCargos ? (
          <p className="text-sm text-muted-foreground">
            Ainda não há cargos com modelo aprovado. Peça ao RH para aprovar os modelos de cargo antes de cadastrar liderados.
          </p>
        ) : (
          <form id="form-liderado" onSubmit={enviar} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="liderado-nome">Nome</Label>
              <Input id="liderado-nome" required value={form.nome} onChange={(e) => campo("nome")(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="liderado-email">E-mail</Label>
              <Input id="liderado-email" type="email" required value={form.email} onChange={(e) => campo("email")(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Vínculo</Label>
                <Select value={form.vinculo} onValueChange={campo("vinculo")}>
                  <SelectTrigger aria-label="Vínculo"><SelectValue placeholder="Escolha" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="estagiario">Estagiário</SelectItem>
                    <SelectItem value="efetivo">Efetivo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Cargo</Label>
                <Select value={form.cargo_id} onValueChange={(valor) => setForm((f) => ({ ...f, cargo_id: valor, categoria_id: "" }))}>
                  <SelectTrigger aria-label="Cargo"><SelectValue placeholder="Escolha" /></SelectTrigger>
                  <SelectContent>
                    {(cargos.data ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {cargoEscolhido && cargoEscolhido.perfis.length > 0 && (
              <div className="space-y-1">
                <Label>Perfil técnico</Label>
                <Select value={form.categoria_id} onValueChange={campo("categoria_id")}>
                  <SelectTrigger aria-label="Perfil técnico"><SelectValue placeholder="Escolha" /></SelectTrigger>
                  <SelectContent>
                    {cargoEscolhido.perfis.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{cargoEscolhido.nome} em {p.nome}</SelectItem>
                    ))}
                    {cargoEscolhido.semPerfil && <SelectItem value={SEM_PERFIL}>Só a base comum, sem perfil técnico</SelectItem>}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Define as competências técnicas do modelo de cargo da pessoa.</p>
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="liderado-jira">Usuário no Jira</Label>
              <Input id="liderado-jira" value={form.usuario_jira} onChange={(e) => campo("usuario_jira")(e.target.value)} />
              <p className="text-xs text-muted-foreground">Liga os cards do quadro a esta pessoa. Dá para informar depois.</p>
            </div>
          </form>
        )}

        <DialogFooter>
          <Button type="submit" form="form-liderado" disabled={semCargos || criar.isPending}>
            {criar.isPending ? "Cadastrando..." : "Cadastrar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
