// Entrar na plataforma (RH, líder técnico e liderado usam a mesma tela).
// Depois do login, o AuthContext leva cada perfil para a própria tela, ou para
// a troca de senha no primeiro acesso.

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn, MailCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabaseClient";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TelaDeAcesso } from "@/features/auth/components/TelaDeAcesso";

function RedefinirSenha() {
  const { toast } = useToast();
  const [aberto, setAberto] = useState(false);
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/set-new-password`,
      });
      if (error) throw error;
      setEnviado(true);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Não foi possível enviar o link",
        description: error instanceof Error ? error.message : "Tente de novo em instantes.",
      });
    } finally {
      setEnviando(false);
    }
  };

  const mudar = (abrir: boolean) => {
    setAberto(abrir);
    if (!abrir) {
      setTimeout(() => {
        setEnviado(false);
        setEmail("");
      }, 300);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={mudar}>
      <DialogTrigger asChild>
        <button type="button" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Esqueceu sua senha?
        </button>
      </DialogTrigger>
      <DialogContent>
        {enviado ? (
          <div className="py-6 text-center">
            <MailCheck className="mx-auto mb-4 h-12 w-12 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <DialogTitle className="text-xl">Link enviado</DialogTitle>
            <DialogDescription className="mt-2">
              Confira a sua caixa de entrada e a pasta de spam. O link leva a uma tela para criar a nova senha.
            </DialogDescription>
            <DialogClose asChild>
              <Button className="mt-6 w-full">Fechar</Button>
            </DialogClose>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Redefinir senha</DialogTitle>
              <DialogDescription>Digite o seu e-mail para receber o link de redefinição.</DialogDescription>
            </DialogHeader>
            <form onSubmit={enviar} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor="email-redefinir">E-mail</Label>
                <Input id="email-redefinir" type="email" autoComplete="email" placeholder="voce@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={enviando} />
              </div>
              <Button type="submit" className="w-full" disabled={enviando}>
                {enviando ? "Enviando..." : "Enviar link"}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setEntrando(true);
    setErro(null);
    try {
      const { success } = await login(email, senha);
      if (!success) setErro("E-mail ou senha incorretos. Confira e tente de novo.");
    } catch {
      setErro("Não foi possível entrar agora. Tente de novo em instantes.");
    } finally {
      setEntrando(false);
    }
  };

  return (
    <TelaDeAcesso titulo="Entrar" descricao="Use o e-mail cadastrado pelo RH ou pelo seu líder técnico.">
      <form onSubmit={entrar} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="voce@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={entrando} className="h-11" />
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <Label htmlFor="senha">Senha</Label>
            <RedefinirSenha />
          </div>
          <div className="relative">
            <Input
              id="senha"
              type={verSenha ? "text" : "password"}
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              disabled={entrando}
              className="h-11 pr-11"
            />
            <button
              type="button"
              onClick={() => setVerSenha((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={verSenha ? "Esconder senha" : "Mostrar senha"}
            >
              {verSenha ? <EyeOff className="h-4 w-4" strokeWidth={1.5} /> : <Eye className="h-4 w-4" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {erro && (
          <p className="rounded-lg bg-[#B42318]/10 px-3 py-2 text-sm text-[#B42318]" role="alert">
            {erro}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full gap-2" disabled={entrando}>
          <LogIn className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {entrando ? "Entrando..." : "Entrar"}
        </Button>

        <p className="border-t pt-5 text-xs leading-relaxed text-muted-foreground">
          Primeiro acesso? Entre com a senha temporária que você recebeu. Em seguida, você cria a sua própria senha.
        </p>
      </form>
    </TelaDeAcesso>
  );
}
