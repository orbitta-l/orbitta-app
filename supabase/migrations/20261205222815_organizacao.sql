-- Esquema novo, domínio "organização" (docs/plano-implementacao.md, seção 9).
-- Convive com o esquema antigo (usuario, lider_liderado...) até a virada.

create type public.perfil_tipo as enum ('liderado', 'lider', 'rh', 'diretoria');
create type public.vinculo_tipo as enum ('estagiario', 'efetivo');

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  missao text,
  valores text,
  criado_em timestamptz not null default now()
);

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  nome text not null,
  criado_em timestamptz not null default now(),
  unique (empresa_id, nome)
);

create table public.pessoas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  auth_user_id uuid unique references auth.users (id) on delete cascade,
  nome text not null,
  email text not null,
  vinculo public.vinculo_tipo,
  cargo_id uuid, -- chave estrangeira criada na migração rh_carreira
  usuario_jira text,
  primeiro_acesso boolean not null default true,
  entrou_em date not null default current_date,
  saiu_em date,
  visivel_na_busca boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (empresa_id, email)
);

create table public.perfis (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  perfil public.perfil_tipo not null,
  criado_em timestamptz not null default now(),
  unique (pessoa_id, perfil)
);

create table public.times (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  area_id uuid references public.areas (id) on delete set null,
  lider_id uuid not null references public.pessoas (id) on delete restrict,
  nome text not null,
  ferramenta text not null default 'jira' check (ferramenta in ('jira')),
  projeto_externo text,
  criado_em timestamptz not null default now(),
  unique (empresa_id, nome)
);

create table public.membros_time (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  time_id uuid not null references public.times (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  papel text not null default 'liderado' check (papel in ('liderado', 'lider')),
  criado_em timestamptz not null default now(),
  unique (time_id, pessoa_id)
);

create index on public.areas (empresa_id);
create index on public.pessoas (empresa_id);
create index on public.perfis (empresa_id);
create index on public.times (empresa_id);
create index on public.times (area_id);
create index on public.times (lider_id);
create index on public.membros_time (empresa_id);
create index on public.membros_time (pessoa_id);

-- Funções auxiliares das regras de acesso. São "security definer" para não
-- passarem de novo pelo RLS (evita recursão e subconsulta lenta por linha);
-- as políticas as chamam dentro de (select ...), avaliadas uma vez por consulta.

create function public.pessoa_atual()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.pessoas
  where auth_user_id = auth.uid() and saiu_em is null
$$;

create function public.empresa_atual()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select empresa_id from public.pessoas
  where auth_user_id = auth.uid() and saiu_em is null
$$;

create function public.tenho_perfil(p_perfil public.perfil_tipo)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.perfis pf
    join public.pessoas p on p.id = pf.pessoa_id
    where p.auth_user_id = auth.uid() and p.saiu_em is null and pf.perfil = p_perfil
  )
$$;

-- Verdadeiro se a pessoa logada lidera um time do qual p_pessoa faz parte.
create function public.sou_lider_de(p_pessoa uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.membros_time mt
    join public.times t on t.id = mt.time_id
    join public.pessoas eu on eu.id = t.lider_id
    where mt.pessoa_id = p_pessoa and eu.auth_user_id = auth.uid()
  )
$$;

-- Usadas pelas políticas de times e membros_time, que não podem consultar uma
-- à outra diretamente (o RLS de uma chamaria o da outra, em recursão).
create function public.lidero_time(p_time uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.times t
    join public.pessoas eu on eu.id = t.lider_id
    where t.id = p_time and eu.auth_user_id = auth.uid()
  )
$$;

create function public.sou_membro_do_time(p_time uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membros_time mt
    join public.pessoas eu on eu.id = mt.pessoa_id
    where mt.time_id = p_time and eu.auth_user_id = auth.uid()
  )
$$;

-- Sessão do site: pessoa, perfis e empresa da pessoa logada, numa chamada só.
create function public.minha_sessao()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'pessoa', jsonb_build_object(
      'id', p.id,
      'nome', p.nome,
      'email', p.email,
      'vinculo', p.vinculo,
      'cargo_id', p.cargo_id,
      'primeiro_acesso', p.primeiro_acesso
    ),
    'perfis', coalesce(
      (select jsonb_agg(pf.perfil order by pf.perfil) from public.perfis pf where pf.pessoa_id = p.id),
      '[]'::jsonb
    ),
    'empresa', jsonb_build_object('id', e.id, 'nome', e.nome)
  )
  from public.pessoas p
  join public.empresas e on e.id = p.empresa_id
  where p.auth_user_id = auth.uid() and p.saiu_em is null
$$;

-- Fim do primeiro acesso (troca da senha temporária).
create function public.concluir_primeiro_acesso()
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.pessoas set primeiro_acesso = false
  where auth_user_id = auth.uid()
$$;

revoke execute on function public.pessoa_atual() from public, anon;
revoke execute on function public.empresa_atual() from public, anon;
revoke execute on function public.tenho_perfil(public.perfil_tipo) from public, anon;
revoke execute on function public.sou_lider_de(uuid) from public, anon;
revoke execute on function public.lidero_time(uuid) from public, anon;
revoke execute on function public.sou_membro_do_time(uuid) from public, anon;
grant execute on function public.lidero_time(uuid) to authenticated;
grant execute on function public.sou_membro_do_time(uuid) to authenticated;
revoke execute on function public.minha_sessao() from public, anon;
revoke execute on function public.concluir_primeiro_acesso() from public, anon;
grant execute on function public.pessoa_atual() to authenticated;
grant execute on function public.empresa_atual() to authenticated;
grant execute on function public.tenho_perfil(public.perfil_tipo) to authenticated;
grant execute on function public.sou_lider_de(uuid) to authenticated;
grant execute on function public.minha_sessao() to authenticated;
grant execute on function public.concluir_primeiro_acesso() to authenticated;

-- Regras de acesso. Cadastro e remoção de pessoas, perfis e membros passam
-- pelas Edge Functions (convidar-lider, criar-liderado, remover-liderado).

alter table public.empresas enable row level security;
alter table public.areas enable row level security;
alter table public.pessoas enable row level security;
alter table public.perfis enable row level security;
alter table public.times enable row level security;
alter table public.membros_time enable row level security;

revoke all on public.empresas, public.areas, public.pessoas, public.perfis,
  public.times, public.membros_time from anon;

create policy empresas_leitura on public.empresas for select to authenticated
  using (id = (select public.empresa_atual()));
create policy empresas_rh_edita on public.empresas for update to authenticated
  using (id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (id = (select public.empresa_atual()));

create policy areas_leitura on public.areas for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy areas_rh on public.areas for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy pessoas_leitura on public.pessoas for select to authenticated
  using (
    id = (select public.pessoa_atual())
    or (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
    or public.sou_lider_de(id)
  );

create policy perfis_leitura on public.perfis for select to authenticated
  using (
    pessoa_id = (select public.pessoa_atual())
    or (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  );

create policy times_leitura on public.times for select to authenticated
  using (
    empresa_id = (select public.empresa_atual())
    and (
      lider_id = (select public.pessoa_atual())
      or (select public.tenho_perfil('rh'))
      or public.sou_membro_do_time(id)
    )
  );
create policy times_lider_cria on public.times for insert to authenticated
  with check (
    empresa_id = (select public.empresa_atual())
    and lider_id = (select public.pessoa_atual())
    and (select public.tenho_perfil('lider'))
  );
create policy times_lider_edita on public.times for update to authenticated
  using (lider_id = (select public.pessoa_atual()))
  with check (lider_id = (select public.pessoa_atual()) and empresa_id = (select public.empresa_atual()));

create policy membros_leitura on public.membros_time for select to authenticated
  using (
    pessoa_id = (select public.pessoa_atual())
    or public.lidero_time(time_id)
    or (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  );

grant select, update on public.empresas to authenticated;
grant select, insert, update, delete on public.areas to authenticated;
grant select on public.pessoas, public.perfis, public.membros_time to authenticated;
grant select, insert, update on public.times to authenticated;
