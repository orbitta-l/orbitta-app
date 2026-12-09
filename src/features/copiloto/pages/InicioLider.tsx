// Início do líder técnico (/lider; RF24, ADR 0015): copiloto no estilo das IAs
// de conversa. Saudação pelo horário, campo de pergunta, sugestões e "Para
// hoje" (avaliações pendentes e desenvolvimento parado). Enviar abre a
// conversa num pop-up; fechar apaga a conversa.

import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { CeuEstatico } from "@/shared/ui/CeuEstatico";
import { CriarTimeCard } from "@/features/time/components/CriarTimeCard";
import { useLiderados, useMeuTime } from "@/features/time/hooks";
import { Carregando } from "@/shared/ui/Pagina";
import { carregarParaHoje } from "../api";
import { SUGESTOES, saudacao } from "../copiloto";
import { CampoPergunta } from "../components/CampoPergunta";
import { ConversaCopiloto } from "../components/ConversaCopiloto";

function ParaHoje({ timeId }: { timeId: string }) {
  const liderados = useLiderados(timeId);
  const itens = useQuery({
    queryKey: ["lider", "para-hoje", timeId, liderados.data?.length ?? 0],
    queryFn: () => carregarParaHoje((liderados.data ?? []).map((l) => ({ id: l.id, nome: l.nome }))),
    enabled: !!liderados.data,
  });
  if (!itens.data?.length) return null;
  return (
    <section aria-labelledby="titulo-para-hoje" className="mt-12 w-full text-left">
      <h2 id="titulo-para-hoje" className="text-xs uppercase tracking-wider text-marca-nevoa">Para hoje</h2>
      <ul className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/10">
        {itens.data.map((i) => (
          <li key={i.chave}>
            <Link to={i.link} className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-white outline-none hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-marca-cobre">
              <span>{i.texto}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-marca-nevoa" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function InicioLider() {
  const { pessoa } = useAuth();
  const time = useMeuTime();
  const [pergunta, setPergunta] = useState<string | null>(null);

  if (time.isLoading) return <Carregando />;
  if (!time.data) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-8">
        <CriarTimeCard />
      </div>
    );
  }

  return (
    <div className="px-4 pb-10 sm:px-6">
      <section className="relative isolate overflow-hidden rounded-3xl bg-marca-noite px-4 py-16 text-white sm:px-8 sm:py-24">
        <CeuEstatico className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-70" />
        <div className="mx-auto flex max-w-[720px] flex-col items-center text-center">
          <h1 className="font-titulo text-[28px] leading-tight">{saudacao(new Date(), pessoa?.nome ?? "")}</h1>
          <p className="mt-3 text-marca-nevoa">Pergunte sobre o seu time.</p>

          <CampoPergunta className="mt-8 w-full text-left" aoEnviar={setPergunta} />

          <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Sugestões de pergunta">
            {SUGESTOES.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => setPergunta(s)}
                  className="rounded-full border border-marca-nevoa/40 px-4 py-1.5 text-sm text-white outline-none transition-colors hover:border-marca-cobre focus-visible:ring-2 focus-visible:ring-marca-cobre"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>

          <ParaHoje timeId={time.data.id} />
        </div>
      </section>

      {pergunta && <ConversaCopiloto key={pergunta} perguntaInicial={pergunta} aoFechar={() => setPergunta(null)} />}
    </div>
  );
}
