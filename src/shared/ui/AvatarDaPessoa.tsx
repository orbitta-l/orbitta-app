// Foto da pessoa (ou as iniciais, se não tem foto ou a imagem falha). A foto é
// vista por toda a empresa (decisão de 9/12); a moldura vem de quem usa.

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { iniciais } from "@/features/auth/useSair";

interface AvatarDaPessoaProps {
  nome: string;
  foto?: string | null;
  /** Tamanho, forma e fundo da moldura. */
  className?: string;
  /** Cor e tamanho das iniciais. */
  classeDasIniciais?: string;
}

export function AvatarDaPessoa({ nome, foto, className, classeDasIniciais }: AvatarDaPessoaProps) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [foto]);
  const comFoto = !!foto && !falhou;

  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden", className)}>
      {comFoto ? (
        <img src={foto!} alt={nome} onError={() => setFalhou(true)} className="h-full w-full object-cover" />
      ) : (
        <span className={cn("font-semibold", classeDasIniciais)} aria-hidden="true">
          {iniciais(nome)}
        </span>
      )}
    </span>
  );
}
