// Materiais de um passo da etapa: vídeos tocam na própria página (o player do
// YouTube sem cookies só carrega no clique); documentação, artigos e exercícios
// abrem em nova aba. Título, canal, duração e foco ficam em texto, fora da imagem.

import { useState } from "react";
import { Award, BookOpen, Dumbbell, ExternalLink, FileText, GraduationCap, Play, type LucideIcon } from "lucide-react";
import type { MaterialDoPasso, TipoMaterial } from "../api";
import { capaDoVideo, idDoYoutube, minutoDoInicio, urlDoPlayer } from "../youtube";

const TIPO: Record<TipoMaterial, { rotulo: string; icone: LucideIcon }> = {
  video: { rotulo: "Vídeo", icone: Play },
  documentacao: { rotulo: "Documentação", icone: BookOpen },
  artigo: { rotulo: "Artigo", icone: FileText },
  exercicio: { rotulo: "Exercício", icone: Dumbbell },
  curso: { rotulo: "Curso", icone: GraduationCap },
  certificacao: { rotulo: "Certificação", icone: Award },
};

const duracao = (min: number | null) => (min ? ` · cerca de ${min} min` : "");

function Video({ material, id }: { material: MaterialDoPasso; id: string }) {
  const [tocando, setTocando] = useState(false);
  const { conteudo, foco, inicio_seg } = material;
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <div className="relative aspect-video bg-marca-noite">
        {tocando ? (
          <iframe
            src={urlDoPlayer(id, inicio_seg)}
            title={`Vídeo: ${conteudo.titulo}`}
            className="absolute inset-0 h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            onClick={() => setTocando(true)}
            className="group absolute inset-0 grid place-items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-marca-cobre"
          >
            <img src={capaDoVideo(id)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity duration-200 group-hover:opacity-100" />
            <span className="relative grid h-14 w-14 place-items-center rounded-full bg-white text-marca-noite shadow-lg transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none">
              <Play className="ml-0.5 h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="sr-only">
              Assistir: {conteudo.titulo}
              {inicio_seg ? `, a partir de ${minutoDoInicio(inicio_seg)}` : ""}
            </span>
          </button>
        )}
      </div>
      <figcaption className="space-y-1 p-3">
        <p className="text-sm font-medium text-foreground">{conteudo.titulo}</p>
        <p className="text-xs text-muted-foreground">
          {conteudo.fornecedor}
          {duracao(conteudo.duracao_min)}
          {inicio_seg ? ` · começa em ${minutoDoInicio(inicio_seg)}` : ""}
        </p>
        {foco && <p className="text-xs text-foreground">{foco}</p>}
        <a href={conteudo.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
          Abrir no YouTube
          <ExternalLink className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
          <span className="sr-only">(abre em nova aba)</span>
        </a>
      </figcaption>
    </figure>
  );
}

function Link({ material }: { material: MaterialDoPasso }) {
  const { conteudo, foco } = material;
  const { rotulo, icone: Icone } = TIPO[conteudo.tipo] ?? TIPO.documentacao;
  return (
    <a
      href={conteudo.url}
      target="_blank"
      rel="noreferrer"
      className="group flex gap-3 rounded-xl border p-3 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-cobre"
    >
      <Icone className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">{conteudo.titulo}</span>
        <span className="block text-xs text-muted-foreground">
          {rotulo} · {conteudo.fornecedor}
          {duracao(conteudo.duracao_min)}
        </span>
        {foco && <span className="mt-1 block text-xs text-foreground">{foco}</span>}
      </span>
      <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" strokeWidth={1.5} aria-hidden="true" />
      <span className="sr-only">(abre em nova aba)</span>
    </a>
  );
}

export function MateriaisDoPasso({ materiais }: { materiais: MaterialDoPasso[] }) {
  if (!materiais.length) return null;
  const videos = materiais.flatMap((m) => {
    const id = m.conteudo.tipo === "video" ? idDoYoutube(m.conteudo.url) : null;
    return id ? [{ m, id }] : [];
  });
  const outros = materiais.filter((m) => !videos.some((v) => v.m === m));
  return (
    <div className="space-y-3">
      {videos.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {videos.map(({ m, id }) => (
            <Video key={m.conteudo.url} material={m} id={id} />
          ))}
        </div>
      )}
      {outros.length > 0 && (
        <ul className="grid gap-2">
          {outros.map((m) => (
            <li key={m.conteudo.url}>
              <Link material={m} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
