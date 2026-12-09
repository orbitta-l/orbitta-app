// Cartão de perfil no topo da barra lateral do liderado: foto (ou iniciais)
// sobre fundo cobre, nome, um traço cobre decorativo, o perfil e o e-mail.
// Só conquistas e identificação: nada de maturidade, prontidão ou nível.
// Texto sempre branco ou névoa sobre o fundo escuro; cobre só em fundo e traço.

import { useState } from "react";
import { Mail } from "lucide-react";
import { iniciais } from "@/features/auth/useSair";

interface CartaoLideradoProps {
  nome: string;
  email: string;
  foto?: string | null;
}

export function CartaoLiderado({ nome, email, foto }: CartaoLideradoProps) {
  const [fotoFalhou, setFotoFalhou] = useState(false);
  const comFoto = !!foto && !fotoFalhou;

  return (
    <section
      aria-label={nome}
      className="relative mx-3 mb-2 flex flex-col items-center gap-2 rounded-2xl bg-white/[0.06] px-4 py-5 text-center"
    >
      <span
        data-parte="foto"
        className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-marca-nevoa/30 bg-marca-cobre"
      >
        {comFoto ? (
          <img src={foto!} alt={nome} onError={() => setFotoFalhou(true)} className="h-full w-full object-cover object-bottom" />
        ) : (
          <span className="text-lg font-semibold text-marca-preto" aria-hidden="true">
            {iniciais(nome)}
          </span>
        )}
      </span>

      <p data-parte="nome" className="max-w-full truncate font-subtitulo text-[18px] leading-tight text-white" title={nome}>
        {nome}
      </p>
      <span data-parte="traco" className="h-[3px] w-8 rounded-full bg-marca-cobre" aria-hidden="true" />

      <p data-parte="perfil" className="text-[13px] text-marca-nevoa">
        Liderado
      </p>

      <p data-parte="email" className="flex max-w-full items-center gap-1.5 text-xs text-marca-nevoa" title={email}>
        <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        <span className="truncate">{email}</span>
      </p>
    </section>
  );
}
