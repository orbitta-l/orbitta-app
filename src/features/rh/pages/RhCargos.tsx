// Passo 3 do RH: cada cargo real e o estado do seu modelo. Daqui o RH gera o
// modelo com IA, monta à mão, edita o rascunho ou abre uma nova versão.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Hammer, Pencil, Sparkles, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { mensagemDeErro } from "@/shared/lib/erros";
import { SeletorCbo } from "../components/SeletorCbo";
import { useAbrirNovaVersao, useCargos, useCriarModeloEmBranco, useDefinirCbo, useGerarModelo } from "../hooks";

export default function RhCargos() {
  const { empresa } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const cargos = useCargos();
  const gerar = useGerarModelo();
  const emBranco = useCriarModeloEmBranco();
  const novaVersao = useAbrirNovaVersao();
  const definirCbo = useDefinirCbo();
  const [gerandoPara, setGerandoPara] = useState<string | null>(null);

  const falhou = (titulo: string) => (erro: unknown) =>
    toast({ variant: "destructive", title: titulo, description: mensagemDeErro(erro) });

  const gerarComIa = (cargoId: string) => {
    setGerandoPara(cargoId);
    gerar.mutate(cargoId, {
      onSuccess: ({ modelo_id, avisos }) => {
        if (avisos.length) toast({ title: "Modelo gerado com avisos", description: avisos.join(" ") });
        navigate(`/rh/modelos/${modelo_id}`);
      },
      onError: falhou("Não foi possível gerar o modelo"),
      onSettled: () => setGerandoPara(null),
    });
  };

  return (
    <div className="mx-auto max-w-5xl p-6">
      <CabecalhoPagina
        titulo="Cargos e modelos"
        descricao="Cada cargo precisa de um modelo aprovado: as competências esperadas, a rubrica de cada nível e o peso de cada competência."
        acoes={
          <Button asChild variant="outline">
            <Link to="/rh/conferencia">Acrescentar cargos</Link>
          </Button>
        }
      />

      <Consulta consulta={cargos}>
        {(lista) =>
          lista.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              Nenhum cargo ainda. Confirme os cargos na conferência dos documentos.
            </Card>
          ) : (
            <ul className="space-y-3">
              {lista.map((cargo) => {
                const modelos = [...cargo.modelos_cargo].sort((a, b) => b.versao - a.versao);
                const aprovado = modelos.find((m) => m.status === "aprovado");
                const rascunho = modelos.find((m) => m.status === "rascunho");
                const ultimaVersao = modelos[0]?.versao ?? 0;
                const area = (cargo.areas as { nome: string } | null)?.nome;

                return (
                  <li key={cargo.id}>
                    <Card className="flex flex-wrap items-center gap-4 p-5">
                      <div className="min-w-[14rem] flex-1">
                        <p className="font-medium">
                          {cargo.nome}
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            nível {cargo.nivel_ordem}{area ? ` · ${area}` : ""}
                          </span>
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {aprovado && <Badge>Versão {aprovado.versao} aprovada</Badge>}
                          {rascunho && <Badge variant="secondary">Rascunho da versão {rascunho.versao}</Badge>}
                          {!aprovado && !rascunho && <Badge variant="outline">Sem modelo</Badge>}
                        </div>
                      </div>

                      <div className="w-full sm:w-72">
                        <SeletorCbo
                          valor={cargo.cbo_id}
                          desabilitado={definirCbo.isPending}
                          aoMudar={(cboId) =>
                            definirCbo.mutate({ cargoId: cargo.id, cboId }, { onError: falhou("Não foi possível salvar a ocupação") })
                          }
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {rascunho ? (
                          <Button asChild className="gap-2">
                            <Link to={`/rh/modelos/${rascunho.id}`}>
                              <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                              Editar rascunho
                            </Link>
                          </Button>
                        ) : (
                          <>
                            <Button
                              className="gap-2"
                              disabled={!cargo.cbo_id || gerar.isPending}
                              title={cargo.cbo_id ? undefined : "Escolha a ocupação CBO antes"}
                              onClick={() => gerarComIa(cargo.id)}
                            >
                              <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                              {gerandoPara === cargo.id ? "Gerando (até 2 minutos)..." : aprovado ? "Gerar nova versão com IA" : "Gerar com IA"}
                            </Button>
                            {aprovado ? (
                              <Button
                                variant="outline"
                                className="gap-2"
                                disabled={novaVersao.isPending}
                                onClick={() =>
                                  novaVersao.mutate(aprovado.id, {
                                    onSuccess: (id) => navigate(`/rh/modelos/${id}`),
                                    onError: falhou("Não foi possível abrir a nova versão"),
                                  })
                                }
                              >
                                <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                                Editar (nova versão)
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                className="gap-2"
                                disabled={emBranco.isPending}
                                onClick={() =>
                                  emBranco.mutate(
                                    { empresaId: empresa?.id ?? "", cargoId: cargo.id, versaoAnterior: ultimaVersao },
                                    { onSuccess: (id) => navigate(`/rh/modelos/${id}`), onError: falhou("Não foi possível criar o rascunho") },
                                  )
                                }
                              >
                                <Hammer className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                                Montar à mão
                              </Button>
                            )}
                          </>
                        )}
                        {aprovado && (
                          <Button asChild variant="ghost" className="gap-2">
                            <Link to={`/rh/modelos/${aprovado.id}`}>
                              <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                              Ver aprovado
                            </Link>
                          </Button>
                        )}
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )
        }
      </Consulta>
    </div>
  );
}
