// Trilha de um liderado na ficha do líder (matriz: o líder do time vê a trilha).
// O líder responde aos pedidos de ajuste: manter a etapa ou trocar por outra.

import { Check, Repeat, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { Carregando, ErroCarregamento } from "@/shared/ui/Pagina";
import { useResponderAjuste, useTrilha } from "../hooks";
import { CartaoEtapa } from "./CartaoEtapa";

export function TrilhaDoLiderado({ pessoaId }: { pessoaId: string }) {
  const consulta = useTrilha(pessoaId);
  const responder = useResponderAjuste();
  const avisar = useAvisoDeErro();

  if (consulta.isLoading) return <Carregando texto="Carregando a trilha..." />;
  if (consulta.error || !consulta.data) return <ErroCarregamento erro={consulta.error} tentarDeNovo={() => void consulta.refetch()} />;

  const etapas = consulta.data.etapas;
  const ocupando = etapas.filter((e) => e.status === "ativa" || e.status === "ajuste_pedido");
  const comprovadas = etapas.filter((e) => e.status === "comprovada").length;

  return (
    <section className="rounded-3xl border bg-card p-6">
      <h2 className="flex items-center gap-2 font-medium text-foreground">
        <Route className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
        Trilha
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {comprovadas} {comprovadas === 1 ? "etapa comprovada" : "etapas comprovadas"} · {consulta.data.barreirasSuperadas}{" "}
        {consulta.data.barreirasSuperadas === 1 ? "desafio superado" : "desafios superados"}
      </p>
      {ocupando.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nenhuma etapa em andamento. A trilha se monta na próxima sincronização ou quando o liderado abrir a tela dele.</p>
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {ocupando.map((etapa) => (
            <div key={etapa.id} className="space-y-2">
              <CartaoEtapa etapa={etapa} />
              {etapa.status === "ajuste_pedido" && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2"
                    disabled={responder.isPending}
                    onClick={() => responder.mutate({ etapaId: etapa.id, manter: true }, { onError: (e) => avisar("Não foi possível responder", e) })}
                  >
                    <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    Manter a etapa
                  </Button>
                  <Button
                    size="sm"
                    variant="destaque"
                    className="gap-2"
                    disabled={responder.isPending}
                    onClick={() => responder.mutate({ etapaId: etapa.id, manter: false }, { onError: (e) => avisar("Não foi possível responder", e) })}
                  >
                    <Repeat className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    Trocar por outra
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
