import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, CheckCircle2, KeyRound } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PasswordStrengthIndicator } from "@/components/PasswordStrengthIndicator";
import { TelaDeAcesso } from "@/features/auth/components/TelaDeAcesso";
import { CarregandoTela } from "@/shared/ui/CarregandoOrbita";
import { useAuth } from "@/context/AuthContext";

const passwordSchema = z
  .object({
    newPassword: z.string().min(8, "A senha deve ter no mínimo 8 caracteres."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

type PasswordFormData = z.infer<typeof passwordSchema>;

export default function SetNewPassword() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile, pessoa, destinoInicial, updateFirstLoginStatus, loading: authLoading, session } = useAuth();
  // Esquema novo (pessoas) ou antigo (usuario).
  const primeiroAcesso = pessoa ? pessoa.primeiro_acesso : profile?.first_login;

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    mode: "onBlur",
  });

  const watchedPassword = watch("newPassword");

  // Detecta fluxo de recuperação via hash ou query (type=recovery) e estabelece sessão com tokens do Supabase
  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;
    // Supabase normalmente envia no hash, mas tratamos query-string como fallback
    const params = new URLSearchParams(hash ? hash.replace("#", "") : search.replace("?", ""));
    const type = params.get("type");
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");

    if (type === "recovery" && access_token && refresh_token) {
      setIsRecoveryMode(true);
      supabase.auth
        .setSession({ access_token, refresh_token })
        .then(({ error }) => {
          if (error) {
            toast({
              variant: "destructive",
              title: "Link inválido ou expirado",
              description: "Solicite um novo link de recuperação.",
            });
          }
        })
        .finally(() => setSessionReady(true));
    } else {
      setSessionReady(true);
    }
  }, [toast]);

  // Evita redirecionar quem está em recuperação; só redireciona se já tiver senha definida
  useEffect(() => {
    if (!authLoading && primeiroAcesso === false && destinoInicial && !isRecoveryMode) {
      toast({
        title: "Acesso não necessário",
        description: "Sua senha já foi definida. Redirecionando para o painel.",
      });
      navigate(destinoInicial, { replace: true });
    }
  }, [primeiroAcesso, destinoInicial, authLoading, navigate, toast, isRecoveryMode]);

  const onSubmit = async (data: PasswordFormData) => {
    setIsLoading(true);

    // Fluxo de recuperação via e-mail do Supabase
    if (isRecoveryMode) {
      try {
        const { error } = await supabase.auth.updateUser({ password: data.newPassword });
        if (error) throw error;
        setIsSuccess(true);
        setTimeout(() => navigate("/login", { replace: true }), 3000);
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Erro ao redefinir senha",
          description: error instanceof Error && error.message ? error.message : "Link inválido ou expirado. Solicite novamente.",
        });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Fluxo de primeiro acesso (usuário já autenticado)
    if (!session?.user?.id) {
      toast({
        variant: "destructive",
        title: "Sessão inválida",
        description: "Não foi possível identificar seu usuário. Por favor, faça login novamente.",
      });
      setIsLoading(false);
      navigate("/login");
      return;
    }

    const authUid = session.user.id;

    try {
      // A senha muda antes da marca de primeiro acesso: se a troca falhar,
      // a pessoa continua nesta tela em vez de ficar com a senha temporária.
      const { error: updateError } = await supabase.auth.updateUser({ password: data.newPassword });
      if (updateError) {
        throw updateError;
      }

      const { success, error: flagError } = await updateFirstLoginStatus(authUid);
      if (!success) {
        throw new Error(flagError || "A senha foi trocada, mas não foi possível concluir o primeiro acesso. Entre de novo.");
      }

      // O AuthContext leva para a tela certa assim que o primeiro acesso é concluído.
      setIsSuccess(true);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao definir nova senha",
        description: error instanceof Error && error.message ? error.message : "Ocorreu um erro. Tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!sessionReady) {
    return <CarregandoTela />;
  }

  if (isSuccess) {
    return (
      <TelaDeAcesso titulo="Senha criada">
        <div className="text-center">
          <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-primary" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            {isRecoveryMode
              ? "Tudo certo. Você vai para a tela de entrar em instantes."
              : "Tudo certo. Estamos abrindo a sua área em instantes."}
          </p>
        </div>
      </TelaDeAcesso>
    );
  }

  const campoSenha = (
    id: string,
    rotulo: string,
    campo: "newPassword" | "confirmPassword",
    visivel: boolean,
    alternar: () => void,
    autoComplete: string,
  ) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{rotulo}</Label>
      <div className="relative">
        <Input id={id} type={visivel ? "text" : "password"} autoComplete={autoComplete} {...register(campo)} disabled={isLoading} className="h-11 pr-11" />
        <button
          type="button"
          onClick={alternar}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
          aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
        >
          {visivel ? <EyeOff className="h-4 w-4" strokeWidth={1.5} /> : <Eye className="h-4 w-4" strokeWidth={1.5} />}
        </button>
      </div>
    </div>
  );

  return (
    <TelaDeAcesso
      titulo={isRecoveryMode ? "Redefinir senha" : "Crie a sua senha"}
      descricao={
        isRecoveryMode
          ? "Escolha uma senha nova para a sua conta."
          : "É o seu primeiro acesso. Troque a senha temporária por uma só sua."
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          {campoSenha("new-password", "Nova senha", "newPassword", showNewPassword, () => setShowNewPassword((v) => !v), "new-password")}
          <PasswordStrengthIndicator password={watchedPassword} />
          {errors.newPassword && <p className="mt-1 text-sm text-[#B42318]">{errors.newPassword.message}</p>}
          {!errors.newPassword && <p className="mt-1 text-xs text-muted-foreground">Mínimo de 8 caracteres.</p>}
        </div>
        <div>
          {campoSenha("confirm-password", "Confirme a nova senha", "confirmPassword", showConfirmPassword, () => setShowConfirmPassword((v) => !v), "new-password")}
          {errors.confirmPassword && <p className="mt-1 text-sm text-[#B42318]">{errors.confirmPassword.message}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full gap-2" disabled={isLoading}>
          <KeyRound className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {isLoading ? "Salvando..." : "Salvar senha e entrar"}
        </Button>
      </form>
    </TelaDeAcesso>
  );
}
