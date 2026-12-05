// Mostra a senha temporária de uma conta recém-criada (líder ou liderado) uma
// única vez, para quem cadastrou repassar. A pessoa troca no primeiro acesso.

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface ContaCriada {
  nome: string;
  email: string;
  senha: string;
}

export function SenhaTemporariaDialog({ conta, aoFechar }: { conta: ContaCriada | null; aoFechar: () => void }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    if (!conta) return;
    await navigator.clipboard.writeText(`E-mail: ${conta.email}\nSenha temporária: ${conta.senha}`);
    setCopiado(true);
  };

  return (
    <Dialog open={!!conta} onOpenChange={(aberto) => { if (!aberto) { setCopiado(false); aoFechar(); } }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            Conta criada para {conta?.nome}
          </DialogTitle>
          <DialogDescription>
            Repasse o e-mail e a senha temporária por um canal seguro. A senha aparece só agora e precisa ser trocada no primeiro acesso.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md border p-4 text-sm">
          <dt className="text-muted-foreground">E-mail</dt>
          <dd className="font-medium">{conta?.email}</dd>
          <dt className="text-muted-foreground">Senha temporária</dt>
          <dd className="font-mono font-medium">{conta?.senha}</dd>
        </dl>
        <DialogFooter>
          <Button variant="outline" onClick={copiar} className="gap-2">
            {copiado ? <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> : <Copy className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
            {copiado ? "Copiado" : "Copiar"}
          </Button>
          <Button onClick={aoFechar}>Concluir</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
