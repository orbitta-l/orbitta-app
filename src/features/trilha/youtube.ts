// Vídeos do YouTube nos materiais da etapa: o id sai do link do catálogo e o
// player usa o domínio sem cookies, carregado só quando a pessoa clica.

const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com", "youtube-nocookie.com"]);
const ID = /^[A-Za-z0-9_-]{11}$/;

export function idDoYoutube(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!HOSTS.has(u.hostname)) return null;
  const candidato =
    u.hostname === "youtu.be"
      ? u.pathname.slice(1)
      : u.pathname === "/watch"
        ? u.searchParams.get("v")
        : u.pathname.startsWith("/embed/")
          ? u.pathname.slice("/embed/".length)
          : null;
  return candidato && ID.test(candidato) ? candidato : null;
}

export function urlDoPlayer(id: string, inicioSeg: number | null): string {
  const inicio = inicioSeg ? `&start=${Math.floor(inicioSeg)}` : "";
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${inicio}`;
}

export const capaDoVideo = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** "10:28" para mostrar onde o vídeo começa. */
export function minutoDoInicio(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
