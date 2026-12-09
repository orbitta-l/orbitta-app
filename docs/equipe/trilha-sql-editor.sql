-- Rode este arquivo inteiro no SQL Editor do Supabase (projeto ORBITTA).
-- É a migração supabase/migrations/20261209120000_trilha_e_comprovacao.sql.
-- Rode uma vez só: ela cria tabelas e daria erro de "já existe" na segunda vez.

-- Trilha e comprovação (RF18 a RF20; roteiro da demonstração, passos 4 e 5).
--
-- A trilha do liderado tem até 3 etapas ativas, montadas em código a partir das
-- barreiras abertas, das tecnologias muito usadas pelo time (necessidades) e
-- dos interesses (no máximo 1 etapa de interesse). Cada etapa tem os passos
-- entender, praticar, aplicar e comprovar, e um conteúdo do catálogo.
-- Um card novo com a mesma tecnologia e dificuldade até 3 comprova a etapa:
-- ela vira evidência forte (regra 10.3) e a barreira ligada vira "superada".
--
-- Escrita só pelas Edge Functions (trilha e sincronizar-jira). Leitura pela
-- função de visibilidade: a própria pessoa e o líder do time (PRD, seção 3).

-- Catálogo de conteúdos. empresa_id nulo = catálogo base (documentação oficial);
-- o RH pode acrescentar os conteúdos dos fornecedores preferidos da empresa.
create table public.conteudos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid references public.empresas (id) on delete cascade,
  tecnologia text not null,
  titulo text not null,
  fornecedor text not null,
  url text not null,
  tipo text not null check (tipo in ('documentacao', 'curso', 'video', 'artigo', 'certificacao')),
  trecho text,
  duracao_min smallint,
  preferido boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on public.conteudos (empresa_id);
create index on public.conteudos (tecnologia);

insert into public.conteudos (tecnologia, titulo, fornecedor, url, tipo, trecho, duracao_min) values
  ('Docker', 'Get started with Docker', 'Documentação oficial do Docker', 'https://docs.docker.com/get-started/', 'documentacao', 'Partes sobre imagens, contêineres e volumes', 60),
  ('Docker', 'Docker Compose: primeiros passos', 'Documentação oficial do Docker', 'https://docs.docker.com/compose/gettingstarted/', 'documentacao', 'Do arquivo compose.yaml até subir os serviços', 40),
  ('Jest', 'Getting Started', 'Documentação oficial do Jest', 'https://jestjs.io/docs/getting-started', 'documentacao', 'Primeiro teste e a função expect', 30),
  ('Jest', 'Mock Functions', 'Documentação oficial do Jest', 'https://jestjs.io/docs/mock-functions', 'documentacao', 'Como simular dependências nos testes', 30),
  ('React', 'Quick Start', 'Documentação oficial do React', 'https://react.dev/learn', 'documentacao', 'Componentes, props e estado', 45),
  ('TypeScript', 'The TypeScript Handbook', 'Documentação oficial do TypeScript', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'documentacao', 'Tipos do dia a dia e funções', 60),
  ('JavaScript', 'Guia de JavaScript', 'MDN Web Docs', 'https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Guide', 'documentacao', 'Funções, objetos e promessas', 60),
  ('HTML e CSS', 'Aprenda CSS', 'MDN Web Docs', 'https://developer.mozilla.org/pt-BR/docs/Learn/CSS', 'documentacao', 'Layout com flexbox e grid', 60),
  ('Node.js', 'Introduction to Node.js', 'Documentação oficial do Node.js', 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs', 'documentacao', 'Módulos, eventos e servidor HTTP', 45),
  ('PostgreSQL', 'Tutorial do PostgreSQL', 'Documentação oficial do PostgreSQL', 'https://www.postgresql.org/docs/current/tutorial.html', 'documentacao', 'Consultas, junções e índices', 60),
  ('Git', 'Pro Git', 'Documentação oficial do Git', 'https://git-scm.com/book/pt-br/v2', 'documentacao', 'Ramificações e mesclagem', 60),
  ('Python', 'Tutorial do Python', 'Documentação oficial do Python', 'https://docs.python.org/pt-br/3/tutorial/', 'documentacao', 'Estruturas de dados e módulos', 60),
  ('Java', 'Learn Java', 'Documentação oficial do Java', 'https://dev.java/learn/', 'documentacao', 'Classes, objetos e coleções', 60),
  ('Figma', 'Figma Learn', 'Central de ajuda do Figma', 'https://help.figma.com/', 'documentacao', 'Componentes e auto layout', 40);

-- Uma trilha por pessoa.
create table public.trilhas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null unique references public.pessoas (id) on delete cascade,
  criado_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);
create index on public.trilhas (empresa_id);

create table public.etapas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  trilha_id uuid not null references public.trilhas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  tecnologia text not null,
  objetivo text not null,
  origem text not null check (origem in ('barreira', 'necessidade', 'interesse')),
  barreira_id uuid references public.barreiras (id) on delete set null,
  competencia_id uuid references public.competencias (id) on delete set null,
  conteudo_id uuid references public.conteudos (id) on delete set null,
  prioridade smallint not null check (prioridade between 1 and 3),
  status text not null default 'ativa' check (status in ('ativa', 'comprovada', 'pausada', 'ajuste_pedido')),
  passo text not null default 'entender' check (passo in ('entender', 'praticar', 'aplicar', 'comprovar')),
  -- Texto de cada passo: {entender, praticar, aplicar, comprovar}.
  passos jsonb not null,
  ajuste_motivo text,
  criado_em timestamptz not null default now(),
  ultimo_avanco_em timestamptz not null default now(),
  comprovada_em timestamptz
);
create index on public.etapas (trilha_id, status);
create index on public.etapas (pessoa_id, status);
create index on public.etapas (empresa_id);
create index on public.etapas (barreira_id);
create index on public.etapas (competencia_id);
create index on public.etapas (conteudo_id);

-- No máximo 3 etapas ocupando a trilha (ativa ou com ajuste pedido) por pessoa.
create function public.limitar_etapas_ativas()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status in ('ativa', 'ajuste_pedido') and (
    select count(*) from public.etapas
    where pessoa_id = new.pessoa_id and status in ('ativa', 'ajuste_pedido') and id <> new.id
  ) >= 3 then
    raise exception 'A trilha já tem 3 etapas ativas.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger etapas_no_maximo_3_ativas before insert or update of status on public.etapas
  for each row execute function public.limitar_etapas_ativas();

-- Comprovações: card (automática, na sincronização), mini projeto ou certificado.
create table public.comprovacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  etapa_id uuid not null references public.etapas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  tipo text not null check (tipo in ('card', 'mini_projeto', 'certificacao')),
  card_id uuid references public.cards (id) on delete set null,
  url_prova text,
  parecer_ia text,
  status text not null default 'aprovada' check (status in ('aprovada', 'recusada', 'em_analise')),
  criado_em timestamptz not null default now()
);
create index on public.comprovacoes (etapa_id);
create index on public.comprovacoes (pessoa_id);
create index on public.comprovacoes (empresa_id);
create index on public.comprovacoes (card_id);

-- Função de visibilidade: trilha e etapas seguem a linha "Trilha e etapas" da
-- matriz (a própria pessoa e o líder do time; RH pendente, negado).
create or replace function public.pode_ver(p_pessoa uuid, p_dado text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case
    when p_pessoa is null then false
    when p_dado in ('registros', 'barreiras', 'evidencias', 'autoavaliacao', 'interesses', 'trilha') then
      p_pessoa = public.pessoa_atual() or public.sou_lider_de(p_pessoa)
    when p_dado in ('maturidade', 'avaliacao_comportamental') then
      public.sou_lider_de(p_pessoa)
      or (
        public.tenho_perfil('rh')
        and exists (select 1 from public.pessoas p where p.id = p_pessoa and p.empresa_id = public.empresa_atual())
      )
    else false
  end
$$;

alter table public.conteudos enable row level security;
alter table public.trilhas enable row level security;
alter table public.etapas enable row level security;
alter table public.comprovacoes enable row level security;
revoke all on public.conteudos, public.trilhas, public.etapas, public.comprovacoes from anon;

create policy conteudos_leitura on public.conteudos for select to authenticated
  using (empresa_id is null or empresa_id = (select public.empresa_atual()));
create policy conteudos_rh on public.conteudos for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy trilhas_leitura on public.trilhas for select to authenticated
  using (public.pode_ver(pessoa_id, 'trilha'));
create policy etapas_leitura on public.etapas for select to authenticated
  using (public.pode_ver(pessoa_id, 'trilha'));
create policy comprovacoes_leitura on public.comprovacoes for select to authenticated
  using (public.pode_ver(pessoa_id, 'trilha'));

grant select on public.conteudos, public.trilhas, public.etapas, public.comprovacoes to authenticated;
grant insert, update, delete on public.conteudos to authenticated;
