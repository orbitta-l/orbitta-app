// Trocar a foto de perfil: escolher a imagem, ver a prévia redonda e salvar
// (a imagem é reduzida no navegador para 256x256 WebP). Com foto, dá para
// remover. A foto é vista por toda a empresa (decisão de 9/12).

import { useEffect, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { iniciais } from "@/features/auth/useSair";
import { TIPOS_DE_FOTO, validarFoto } from "../foto";
import { useTrocarFoto } from "../hooks";

export function TrocarFotoDialog({ aberto, aoFechar, nome, fotoAtual }: { aberto: boolean; aoFechar: () => void; nome: string; fotoAtual: string | null }) {
  const { enviar, remover } = useTrocarFoto();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const ocupado = enviar.isPending || remover.isPending;

  useEffect(() => {
    if (!aberto) {
      setArquivo(null);
      setErro(null);
    }
  }, [aberto]);

  useEffect(() => {
    if (!arquivo) return setPrevia(null);
    const url = URL.createObjectURL(arquivo);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);

  const escolher = (f: File | undefined) => {
    if (!f) return;
    const problema = validarFoto(f);
    setErro(problema);
    setArquivo(problema ? null : f);
  };

  const salvar = () => {
    if (!arquivo) return;
    setErro(null);
    enviar.mutate(arquivo, {
      onSuccess: () => {
        toast({ title: "Foto atualizada" });
        aoFechar();
      },
      onError: (e) => setErro(e instanceof Error ? e.message : "Não foi possível enviar a foto. Tente de novo."),
    });
  };

  const tirar = () => {
    setErro(null);
    remover.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "Foto removida" });
        aoFechar();
      },
      onError: (e) => setErro(e instanceof Error ? e.message : "Não foi possível remover a foto. Tente de novo."),
    });
  };

  const mostrada = previa ?? fotoAtual;

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && !ocupado && aoFechar()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Foto de perfil</DialogTitle>
          <DialogDescription>Aparece na barra lateral e para as pessoas da sua empresa. JPG, PNG ou WebP, até 5 MB.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          {mostrada ? (
            <img src={mostrada} alt={`Prévia da foto de ${nome}`} className="h-32 w-32 rounded-full object-cover ring-2 ring-marca-cobre ring-offset-2 ring-offset-background" />
          ) : (
            <span className="flex h-32 w-32 items-center justify-center rounded-full bg-primary text-3xl font-semibold text-primary-foreground" aria-hidden="true">
              {iniciais(nome)}
            </span>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium outline-none focus-within:ring-2 focus-within:ring-marca-cobre hover:bg-muted">
            <Camera className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Escolher imagem
            <input type="file" accept={TIPOS_DE_FOTO.join(",")} className="sr-only" onChange={(e) => escolher(e.target.files?.[0])} disabled={ocupado} />
          </label>
          {erro && (
            <p role="alert" className="text-center text-sm text-destructive">
              {erro}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {fotoAtual ? (
            <Button type="button" variant="ghost" onClick={tirar} disabled={ocupado} className="gap-2">
              <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Remover foto
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={aoFechar} disabled={ocupado}>
              Cancelar
            </Button>
            <Button type="button" onClick={salvar} disabled={!arquivo || ocupado}>
              {enviar.isPending ? "Enviando..." : "Salvar foto"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
