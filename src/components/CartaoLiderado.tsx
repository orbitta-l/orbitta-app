// Cartão de perfil no topo da barra lateral do liderado: foto (ou iniciais)
// sobre fundo cobre (botão para trocar a foto), nome, um traço cobre decorativo, o perfil e o e-mail.
// Só conquistas e identificação: nada de maturidade, prontidão ou nível.
// Texto sempre branco ou névoa sobre o fundo escuro; cobre só em fundo e traço.

import { Mail } from "lucide-react";
import { FotoDaConta } from "@/features/perfil/components/FotoDaConta";

interface CartaoLideradoProps {
  nome: string;
  email: string;
}

export function CartaoLiderado({ nome, email }: CartaoLideradoProps) {
  return (
    <section
      aria-label={nome}
      className="relative mx-3 mb-2 flex flex-col items-center gap-2 rounded-2xl bg-white/[0.06] px-4 py-5 text-center"
    >
      <FotoDaConta
        nome={nome}
        data-parte="foto"
        className="h-16 w-16 rounded-xl border border-marca-nevoa/30 bg-marca-cobre"
        classeDasIniciais="text-lg text-marca-preto"
      />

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
