// Aviso único de erro nas telas: mostra a mensagem específica e, se a sessão
// venceu, oferece "Entrar de novo" (sai e leva para o login).

import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { ErroSessaoExpirada, mensagemDeErro } from "@/shared/lib/erros";

/** Sai da sessão vencida e abre o login. */
export function useEntrarDeNovo() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return useCallback(async () => {
    await logout();
    navigate("/login", { replace: true });
  }, [logout, navigate]);
}

export function useAvisoDeErro() {
  const { toast } = useToast();
  const entrarDeNovo = useEntrarDeNovo();

  return useCallback(
    (titulo: string, erro: unknown) => {
      if (erro instanceof ErroSessaoExpirada) {
        toast({
          variant: "destructive",
          title: "Sua sessão expirou",
          description: "Entre de novo para continuar. O que você já salvou continua aqui.",
          action: (
            <ToastAction altText="Entrar de novo" onClick={() => void entrarDeNovo()}>
              Entrar de novo
            </ToastAction>
          ),
        });
        return;
      }
      toast({ variant: "destructive", title: titulo, description: mensagemDeErro(erro) });
    },
    [toast, entrarDeNovo],
  );
}
