// Álbum de talentos (/lider/album; RF29, RF30): mapa estelar da empresa.
// Figurinhas em ordem alfabética, com 3 competências de destaque; busca por
// competência comprovada, filtros de categoria e especialização. Abrir mostra
// o card de habilidades, feito só de conquistas (regra 25); abrir e guardar
// avisam o liderado. Quem saiu da busca não aparece.

import { useState } from "react";
import { Bookmark, BookmarkCheck, Search, Sparkle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { useAvisoDeErro } from "@/shared/ui/useAvisoDeErro";
import { AvatarDaPessoa } from "@/shared/ui/AvatarDaPessoa";
import { useFotos } from "@/features/perfil/hooks";
import { FiltroSelecao, LinhaDeFiltros } from "@/features/painel/components/GraficosFiltraveis";
import { type Figurinha, filtrarAlbum, opcoesDoAlbum } from "../album";
import { useAlbum, useGuardarFigurinha, useVerFigurinha } from "../hooks";

function Foto({ nome, foto }: { nome: string; foto: string | null }) {
  return (
    <AvatarDaPessoa
      nome={nome}
      foto={foto}
      className="h-16 w-16 rounded-xl border border-marca-nevoa/30 bg-marca-cobre"
      classeDasIniciais="text-lg text-marca-preto"
    />
  );
}

function CardDeHabilidades({ figurinha, foto, aoFechar }: { figurinha: Figurinha; foto: string | null; aoFechar: () => void }) {
  const guardar = useGuardarFigurinha();
  const avisar = useAvisoDeErro();
  const [guardada, setGuardada] = useState(figurinha.guardada);
  const alternar = () =>
    guardar.mutate(
      { pessoaId: figurinha.pessoaId, guardar: !guardada },
      { onSuccess: () => setGuardada((g) => !g), onError: (e) => avisar("Não foi possível guardar a figurinha", e) },
    );
  const grupos = [
    { titulo: "Competências comprovadas no trabalho", itens: figurinha.competencias.map((c) => c.nome) },
    { titulo: "Etapas de trilha comprovadas", itens: figurinha.etapas },
    { titulo: "Desafios superados", itens: figurinha.desafiosSuperados },
  ];

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-0 bg-gradient-to-b from-marca-noite to-[#16204A] text-white sm:max-w-lg [&>button]:text-white">
        <DialogHeader className="items-center text-center">
          <Foto nome={figurinha.nome} foto={foto} />
          <DialogTitle className="mt-2 font-subtitulo text-xl font-normal">{figurinha.nome}</DialogTitle>
          <span className="h-[3px] w-8 rounded-full bg-marca-cobre" aria-hidden="true" />
          <DialogDescription className="text-marca-nevoa">{figurinha.cargo ?? "Liderado"} · card de habilidades, só conquistas</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          {grupos.map((g) => (
            <section key={g.titulo}>
              <h3 className="text-xs uppercase tracking-wider text-marca-nevoa">{g.titulo}</h3>
              {g.itens.length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {g.itens.map((i) => (
                    <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-sm">
                      <Sparkle className="h-3.5 w-3.5 text-marca-cobre" strokeWidth={1.5} aria-hidden="true" />
                      {i}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-marca-nevoa">As primeiras conquistas acendem aqui.</p>
              )}
            </section>
          ))}
        </div>
        <Button variant="destaque" className="mt-2 gap-2 self-center" disabled={guardar.isPending} onClick={alternar}>
          {guardada ? <BookmarkCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> : <Bookmark className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
          {guardada ? "Guardada" : "Guardar"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export default function Album() {
  const album = useAlbum();
  const fotos = useFotos((album.data ?? []).map((f) => f.fotoPath));
  const fotoDe = (f: Figurinha) => (f.fotoPath && fotos.data?.[f.fotoPath]) || null;
  const ver = useVerFigurinha();
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [especializacao, setEspecializacao] = useState("");
  const [aberta, setAberta] = useState<Figurinha | null>(null);

  const abrir = (f: Figurinha) => {
    setAberta(f);
    ver.mutate(f.pessoaId);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
      <CabecalhoPagina
        titulo="Álbum de talentos"
        descricao="O mapa estelar da empresa: cada figurinha mostra só conquistas comprovadas no trabalho. Quem saiu da busca não aparece."
      />
      <Consulta consulta={album}>
        {(figurinhas) => {
          const opcoes = opcoesDoAlbum(figurinhas, categoria || undefined);
          const lista = filtrarAlbum(figurinhas, { busca, categoria: categoria || undefined, especializacao: especializacao || undefined });
          return (
            <>
              <div className="mb-6 space-y-3">
                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por competência comprovada" aria-label="Buscar por competência comprovada" className="pl-9" />
                </div>
                <LinhaDeFiltros aoLimpar={busca || categoria || especializacao ? () => (setBusca(""), setCategoria(""), setEspecializacao("")) : undefined}>
                  <FiltroSelecao rotulo="Categoria" valor={categoria} opcoes={opcoes.categorias.map((c) => ({ valor: c, rotulo: c }))} aoMudar={(v) => (setCategoria(v), setEspecializacao(""))} todas="Todas" />
                  <FiltroSelecao rotulo="Especialização" valor={especializacao} opcoes={opcoes.especializacoes.map((e) => ({ valor: e, rotulo: e }))} aoMudar={setEspecializacao} todas="Todas" />
                </LinhaDeFiltros>
              </div>
              {lista.length === 0 ? (
                <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">Nenhuma figurinha com essa competência comprovada.</p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {lista.map((f) => (
                    <li key={f.pessoaId}>
                      <button
                        type="button"
                        onClick={() => abrir(f)}
                        className="flex h-full w-full flex-col items-center gap-2 rounded-2xl bg-gradient-to-b from-marca-noite to-[#16204A] p-5 text-center text-white outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-marca-cobre motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                      >
                        <Foto nome={f.nome} foto={fotoDe(f)} />
                        <span className="max-w-full truncate font-subtitulo text-lg">{f.nome}</span>
                        <span className="h-[3px] w-8 rounded-full bg-marca-cobre" aria-hidden="true" />
                        <span className="text-xs text-marca-nevoa">{f.cargo ?? "Liderado"}</span>
                        <ul className="mt-2 space-y-1 text-sm" aria-label="Competências de destaque">
                          {f.destaques.length ? (
                            f.destaques.map((d) => (
                              <li key={d} className="flex items-center justify-center gap-1.5">
                                <Star className="h-3.5 w-3.5 text-marca-cobre" strokeWidth={1.5} aria-hidden="true" />
                                {d}
                              </li>
                            ))
                          ) : (
                            <li className="text-marca-nevoa">As primeiras conquistas acendem aqui.</li>
                          )}
                        </ul>
                        {f.guardada && <span className="mt-auto inline-flex items-center gap-1 text-xs text-marca-nevoa"><BookmarkCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />Guardada</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </Consulta>
      {aberta && <CardDeHabilidades key={aberta.pessoaId} figurinha={aberta} foto={fotoDe(aberta)} aoFechar={() => setAberta(null)} />}
    </div>
  );
}
