-- Materiais da etapa (RF18, RF19): cada passo da etapa (entender, praticar,
-- aplicar) pode ter vários materiais do catálogo, como vídeo, documentação, artigo e
-- exercício, com o foco certo para a pessoa e o ponto de início do vídeo. A
-- etapa ganha o "por que esta etapa", ligado aos dados da própria pessoa.
-- Leitura pela linha "Trilha e etapas" da matriz (pode_ver(pessoa, 'trilha'));
-- escrita só pelo papel de serviço. etapas.conteudo_id continua para as etapas
-- montadas antes, que mostram um link só.

alter table public.conteudos drop constraint conteudos_tipo_check;
alter table public.conteudos add constraint conteudos_tipo_check
  check (tipo in ('documentacao', 'curso', 'video', 'artigo', 'certificacao', 'exercicio'));

alter table public.etapas add column motivo text;

create table public.etapa_conteudos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  etapa_id uuid not null references public.etapas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  conteudo_id uuid not null references public.conteudos (id) on delete cascade,
  passo text not null check (passo in ('entender', 'praticar', 'aplicar')),
  ordem smallint not null default 1,
  -- O trecho certo para esta pessoa (seção, minuto, exercício).
  foco text,
  -- Vídeo: começa neste segundo.
  inicio_seg integer check (inicio_seg is null or inicio_seg >= 0),
  unique (etapa_id, conteudo_id)
);
create index on public.etapa_conteudos (etapa_id, passo, ordem);
create index on public.etapa_conteudos (pessoa_id);
create index on public.etapa_conteudos (conteudo_id);
create index on public.etapa_conteudos (empresa_id);

alter table public.etapa_conteudos enable row level security;
revoke all on public.etapa_conteudos from anon;
revoke insert, update, delete on public.etapa_conteudos from authenticated;

create policy etapa_conteudos_leitura on public.etapa_conteudos for select to authenticated
  using (public.pode_ver(pessoa_id, 'trilha'));

grant select on public.etapa_conteudos to authenticated;
