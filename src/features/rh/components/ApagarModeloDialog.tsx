// Apaga o modelo de um cargo (todas as versões). Pede confirmação; o banco
// recusa se houver pessoas no cargo e a mensagem explica o que fazer.

import { Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { mensagemDeErro } from "@/shared/lib/erros";
import { useApagarModelo } from "../hooks";

export function ApagarModeloDialog({
  cargoId,
  cargoNome,
  totalVersoes,
  aoApagar,
  className,
}: {
  cargoId: string;
  cargoNome: string;
  /** Quando não se sabe (no editor), o texto fala em "todas as versões". */
  totalVersoes?: number;
  aoApagar?: () => void;
  className?: string;
}) {
  const { toast } = useToast();
  const apagar = useApagarModelo();

  const confirmar = () =>
    apagar.mutate(cargoId, {
      onSuccess: () => {
        toast({ title: "Modelo apagado", description: `${cargoNome} voltou para "A fazer", pronto para um modelo novo.` });
        aoApagar?.();
      },
      onError: (erro) => toast({ variant: "destructive", title: "Não foi possível apagar", description: mensagemDeErro(erro) }),
    });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive", className)}
          disabled={apagar.isPending}
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Apagar modelo
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar o modelo de {cargoNome}?</AlertDialogTitle>
          <AlertDialogDescription>
            {totalVersoes === 1 ? "O modelo sai" : totalVersoes ? `As ${totalVersoes} versões do modelo saem` : "Todas as versões do modelo saem"}, com os cards e as rubricas. Não dá
            para desfazer. O cargo continua e volta para "A fazer"; as competências ficam no catálogo da empresa.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={confirmar}>
            Apagar modelo
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
