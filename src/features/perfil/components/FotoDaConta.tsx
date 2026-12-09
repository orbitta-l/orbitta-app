// Foto (ou iniciais) da própria pessoa no cartão da conta. É também o botão que
// abre a troca de foto, com um selo de câmera. A foto é vista por toda a
// empresa (decisão de 9/12); só a própria pessoa troca.

import { useState } from "react";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { AvatarDaPessoa } from "@/shared/ui/AvatarDaPessoa";
import { useMinhaFoto } from "../hooks";
import { TrocarFotoDialog } from "./TrocarFotoDialog";

interface FotoDaContaProps {
  nome: string;
  /** Tamanho, forma e fundo da moldura. */
  className?: string;
  /** Cor e tamanho das iniciais. */
  classeDasIniciais?: string;
  "data-parte"?: string;
}

export function FotoDaConta({ nome, className, classeDasIniciais, ...resto }: FotoDaContaProps) {
  const { data: foto } = useMinhaFoto();
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Trocar foto de perfil"
        title="Trocar foto de perfil"
        onClick={() => setAberto(true)}
        data-parte={resto["data-parte"]}
        className={cn(
          "group relative flex shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
          className,
        )}
      >
        <AvatarDaPessoa nome={nome} foto={foto} className="h-full w-full rounded-[inherit]" classeDasIniciais={classeDasIniciais} />
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/30 bg-marca-noite text-white transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none"
        >
          <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
        </span>
      </button>
      <TrocarFotoDialog aberto={aberto} aoFechar={() => setAberto(false)} nome={nome} fotoAtual={foto ?? null} />
    </>
  );
}
