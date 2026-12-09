// Moldura das telas de acesso (entrar, criar e redefinir a senha). Fundo antigo
// da tela de login: a ilustração public/Login.svg (céu noite com nuvens azuis)
// e estrelas cadentes, que param com "reduzir movimento".

import { useState, type ReactNode } from "react";
import { Logo } from "@/shared/ui/Logo";
import { useMovimentoReduzido } from "@/shared/ui/useMovimentoReduzido";

/** Estrelas cadentes do fundo antigo: 15 pontos que cruzam a tela na diagonal. */
function EstrelasCadentes() {
  const reduzido = useMovimentoReduzido();
  const [estrelas] = useState(() =>
    Array.from({ length: 15 }, (_, i) => ({
      id: i,
      topo: Math.random() * 100,
      esquerda: Math.random() * 100,
      atraso: -Math.random() * 3,
      duracao: 1 + Math.random() * 2,
    })),
  );
  if (reduzido) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {estrelas.map((e) => (
        <div
          key={e.id}
          className="absolute"
          style={{ top: `${e.topo}%`, left: `${e.esquerda}%`, animation: `estrela-cadente ${e.duracao}s linear ${e.atraso}s infinite` }}
        >
          <div className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_2px_rgba(255,255,255,0.8)]" />
        </div>
      ))}
      <style>{`
        @keyframes estrela-cadente {
          0% { transform: translate(0, 0); opacity: 0; }
          10%, 90% { opacity: 1; }
          100% { transform: translate(-300px, -300px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

export function TelaDeAcesso({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <main
      className="relative min-h-screen overflow-hidden bg-marca-noite text-white"
      style={{ background: 'url("/Login.svg") center/cover no-repeat, #090F25' }}
    >
      <EstrelasCadentes />
      <div className="relative mx-auto grid min-h-screen min-h-[100svh] max-w-6xl content-center items-center gap-8 px-4 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-12">
        <section className="hidden lg:block">
          <Logo cor="branco" className="h-10" />
          <h1 className="mt-10 max-w-md font-titulo text-3xl leading-snug">Conectando talentos em uma única órbita</h1>
          <p className="mt-4 max-w-md text-marca-nevoa">
            O trabalho real do quadro vira desenvolvimento: evidências, desafios e trilhas, sem carga extra para o líder.
          </p>
        </section>

        <section className="mx-auto w-full max-w-md lg:max-w-none">
          <div className="mb-6 text-center sm:mb-8 lg:hidden">
            <Logo cor="branco" className="mx-auto h-8 sm:h-9" />
            <p className="mt-4 font-titulo text-base leading-snug sm:text-lg">Conectando talentos em uma única órbita</p>
          </div>
          <div className="rounded-2xl bg-card p-5 text-card-foreground shadow-2xl sm:rounded-3xl sm:p-9">
            <h2 className="font-titulo text-xl text-marca-azul">{titulo}</h2>
            {descricao && <p className="mt-2 text-sm text-muted-foreground">{descricao}</p>}
            <div className="mt-6 sm:mt-7">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
