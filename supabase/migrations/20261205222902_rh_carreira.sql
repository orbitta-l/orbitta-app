-- Esquema novo, domínio "RH e carreira" (docs/plano-implementacao.md, seções 3 e 9).
-- O RH envia documentos; a IA propõe cargos e modelos de cargo com fontes;
-- o RH edita o modelo em cards (peso de 1 a 3 por competência) e aprova.

-- Referências públicas (CBO e SFIA 9), globais, conferidas nos sites oficiais.
create table public.referencias_publicas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('cbo', 'sfia_habilidade', 'sfia_comportamento')),
  codigo text not null,
  titulo text not null,
  descricao text not null,
  nivel_min smallint,
  nivel_max smallint,
  url text not null,
  unique (tipo, codigo)
);

create table public.documentos_rh (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  titulo text not null,
  arquivo_path text not null,
  tipo_arquivo text not null,
  texto text,
  status_extracao text not null default 'pendente'
    check (status_extracao in ('pendente', 'lido', 'erro')),
  erro text,
  enviado_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now()
);

create table public.cargos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  area_id uuid references public.areas (id) on delete set null,
  nome text not null,
  nivel_ordem smallint not null,
  cbo_id uuid references public.referencias_publicas (id),
  descricao text,
  -- De onde o cargo saiu: [{documento_id, trecho}] ou [] se cadastrado à mão.
  origem jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  unique (empresa_id, nome)
);

alter table public.pessoas
  add constraint pessoas_cargo_id_fkey foreign key (cargo_id)
  references public.cargos (id) on delete set null;

create table public.competencias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('tecnica', 'comportamental')),
  descricao text,
  criado_em timestamptz not null default now(),
  unique (empresa_id, nome)
);

create table public.modelos_cargo (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  cargo_id uuid not null references public.cargos (id) on delete cascade,
  versao integer not null,
  status text not null default 'rascunho'
    check (status in ('rascunho', 'aprovado', 'arquivado')),
  gerado_por_ia boolean not null default false,
  resumo text,
  aprovado_por uuid references public.pessoas (id) on delete set null,
  aprovado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (cargo_id, versao)
);

-- No máximo uma versão valendo e um rascunho por cargo.
create unique index modelos_cargo_um_aprovado on public.modelos_cargo (cargo_id) where status = 'aprovado';
create unique index modelos_cargo_um_rascunho on public.modelos_cargo (cargo_id) where status = 'rascunho';

-- Cada linha é um card do editor de modelos.
create table public.modelo_competencias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  modelo_cargo_id uuid not null references public.modelos_cargo (id) on delete cascade,
  competencia_id uuid not null references public.competencias (id) on delete restrict,
  peso smallint not null default 2 check (peso between 1 and 3),
  justificativa_peso text,
  ordem integer not null default 0,
  -- [{tipo: 'documento'|'cbo'|'sfia'|'rh', referencia, trecho}]
  fontes jsonb not null default '[]'::jsonb,
  unique (modelo_cargo_id, competencia_id)
);

create table public.rubricas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  modelo_competencia_id uuid not null references public.modelo_competencias (id) on delete cascade,
  nivel text not null check (nivel in ('M1', 'M2', 'M3', 'M4')),
  acao_observavel text not null,
  unique (modelo_competencia_id, nivel)
);

-- Registro de uso da IA, sem conteúdo pessoal (RF32). Só o backend grava.
create table public.uso_ia (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid references public.empresas (id) on delete set null,
  funcionalidade text not null,
  modelo text not null,
  tokens_entrada integer not null,
  tokens_saida integer not null,
  custo_usd numeric(10, 6) not null,
  criado_em timestamptz not null default now()
);

create index on public.documentos_rh (empresa_id);
create index on public.cargos (empresa_id);
create index on public.cargos (area_id);
create index on public.cargos (cbo_id);
create index on public.pessoas (cargo_id);
create index on public.competencias (empresa_id);
create index on public.modelos_cargo (empresa_id);
create index on public.modelo_competencias (empresa_id);
create index on public.modelo_competencias (competencia_id);
create index on public.rubricas (empresa_id);
create index on public.uso_ia (empresa_id);

-- Versões aprovadas ou arquivadas ficam congeladas: só o rascunho é editável.
create function public.garantir_modelo_rascunho()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_modelo uuid;
  v_status text;
begin
  if tg_table_name = 'modelo_competencias' then
    v_modelo := coalesce(new.modelo_cargo_id, old.modelo_cargo_id);
  else
    select mc.modelo_cargo_id into v_modelo
    from public.modelo_competencias mc
    where mc.id = coalesce(new.modelo_competencia_id, old.modelo_competencia_id);
  end if;

  select status into v_status from public.modelos_cargo where id = v_modelo;

  -- Apagar o modelo inteiro (rascunho descartado) apaga os cards em cascata.
  if v_status is not null and v_status <> 'rascunho' then
    raise exception 'Esta versão do modelo já foi aprovada. Edite um rascunho da próxima versão.'
      using errcode = '42501';
  end if;

  return coalesce(new, old);
end;
$$;

create trigger modelo_competencias_so_rascunho
  before insert or update or delete on public.modelo_competencias
  for each row execute function public.garantir_modelo_rascunho();

create trigger rubricas_so_rascunho
  before insert or update or delete on public.rubricas
  for each row execute function public.garantir_modelo_rascunho();

-- Aprova o rascunho: confere que está completo, arquiva a versão anterior.
create function public.aprovar_modelo(p_modelo uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_modelo public.modelos_cargo;
  v_sem_rubrica integer;
begin
  select * into v_modelo from public.modelos_cargo where id = p_modelo;

  if v_modelo.id is null
     or v_modelo.empresa_id <> public.empresa_atual()
     or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;

  if v_modelo.status <> 'rascunho' then
    raise exception 'Só um rascunho pode ser aprovado.';
  end if;

  if not exists (select 1 from public.modelo_competencias where modelo_cargo_id = p_modelo) then
    raise exception 'O modelo precisa de ao menos uma competência.';
  end if;

  select count(*) into v_sem_rubrica
  from public.modelo_competencias mc
  where mc.modelo_cargo_id = p_modelo
    and (
      select count(*) from public.rubricas r
      where r.modelo_competencia_id = mc.id and btrim(r.acao_observavel) <> ''
    ) < 4;

  if v_sem_rubrica > 0 then
    raise exception 'Há % competência(s) sem os quatro níveis da rubrica.', v_sem_rubrica;
  end if;

  update public.modelos_cargo set status = 'arquivado'
  where cargo_id = v_modelo.cargo_id and status = 'aprovado';

  update public.modelos_cargo
  set status = 'aprovado', aprovado_por = public.pessoa_atual(), aprovado_em = now()
  where id = p_modelo;
end;
$$;

-- Abre um rascunho da próxima versão a partir do modelo aprovado.
-- Se já existe um rascunho para o cargo, devolve o existente.
create function public.nova_versao_modelo(p_modelo uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_origem public.modelos_cargo;
  v_novo uuid;
  v_card record;
  v_novo_card uuid;
begin
  select * into v_origem from public.modelos_cargo where id = p_modelo;

  if v_origem.id is null
     or v_origem.empresa_id <> public.empresa_atual()
     or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;

  select id into v_novo from public.modelos_cargo
  where cargo_id = v_origem.cargo_id and status = 'rascunho';
  if v_novo is not null then
    return v_novo;
  end if;

  insert into public.modelos_cargo (empresa_id, cargo_id, versao, status, gerado_por_ia, resumo)
  values (
    v_origem.empresa_id,
    v_origem.cargo_id,
    (select max(versao) + 1 from public.modelos_cargo where cargo_id = v_origem.cargo_id),
    'rascunho',
    false,
    v_origem.resumo
  )
  returning id into v_novo;

  for v_card in
    select * from public.modelo_competencias where modelo_cargo_id = p_modelo
  loop
    insert into public.modelo_competencias (empresa_id, modelo_cargo_id, competencia_id, peso, justificativa_peso, ordem, fontes)
    values (v_card.empresa_id, v_novo, v_card.competencia_id, v_card.peso, v_card.justificativa_peso, v_card.ordem, v_card.fontes)
    returning id into v_novo_card;

    insert into public.rubricas (empresa_id, modelo_competencia_id, nivel, acao_observavel)
    select empresa_id, v_novo_card, nivel, acao_observavel
    from public.rubricas where modelo_competencia_id = v_card.id;
  end loop;

  return v_novo;
end;
$$;

-- Liga uma empresa a uma conta de RH já criada no Supabase Auth.
-- Uso único pela equipe, no SQL Editor: select public.configurar_empresa('Nome', 'rh@empresa.com');
create function public.configurar_empresa(p_nome text, p_email_rh text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_auth uuid;
  v_empresa uuid;
  v_pessoa uuid;
begin
  select id into v_auth from auth.users where lower(email) = lower(p_email_rh);
  if v_auth is null then
    raise exception 'Crie antes o usuário % em Authentication > Users.', p_email_rh;
  end if;

  insert into public.empresas (nome) values (p_nome) returning id into v_empresa;

  insert into public.pessoas (empresa_id, auth_user_id, nome, email, primeiro_acesso)
  values (v_empresa, v_auth, 'RH ' || p_nome, lower(p_email_rh), false)
  returning id into v_pessoa;

  insert into public.perfis (empresa_id, pessoa_id, perfil) values (v_empresa, v_pessoa, 'rh');

  return v_empresa;
end;
$$;

revoke execute on function public.garantir_modelo_rascunho() from public, anon, authenticated;
revoke execute on function public.aprovar_modelo(uuid) from public, anon;
revoke execute on function public.nova_versao_modelo(uuid) from public, anon;
revoke execute on function public.configurar_empresa(text, text) from public, anon, authenticated;
grant execute on function public.aprovar_modelo(uuid) to authenticated;
grant execute on function public.nova_versao_modelo(uuid) to authenticated;

-- Regras de acesso: o RH da empresa edita; quem é da empresa lê cargos e
-- modelos (o líder escolhe o cargo do liderado entre os modelos aprovados).

alter table public.referencias_publicas enable row level security;
alter table public.documentos_rh enable row level security;
alter table public.cargos enable row level security;
alter table public.competencias enable row level security;
alter table public.modelos_cargo enable row level security;
alter table public.modelo_competencias enable row level security;
alter table public.rubricas enable row level security;
alter table public.uso_ia enable row level security;

revoke all on public.referencias_publicas, public.documentos_rh, public.cargos,
  public.competencias, public.modelos_cargo, public.modelo_competencias,
  public.rubricas, public.uso_ia from anon;
revoke all on public.uso_ia from authenticated;

create policy referencias_leitura on public.referencias_publicas for select to authenticated
  using (true);

create policy documentos_rh_rh on public.documentos_rh for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy cargos_leitura on public.cargos for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy cargos_rh on public.cargos for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy competencias_leitura on public.competencias for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy competencias_rh on public.competencias for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy modelos_leitura on public.modelos_cargo for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy modelos_rh_cria on public.modelos_cargo for insert to authenticated
  with check (
    empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh'))
    and status = 'rascunho'
  );
create policy modelos_rh_edita_rascunho on public.modelos_cargo for update to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho')
  with check (empresa_id = (select public.empresa_atual()) and status = 'rascunho');
create policy modelos_rh_descarta_rascunho on public.modelos_cargo for delete to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho');

create policy modelo_competencias_leitura on public.modelo_competencias for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy modelo_competencias_rh on public.modelo_competencias for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy rubricas_leitura on public.rubricas for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy rubricas_rh on public.rubricas for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

-- Arquivos do RH: bucket privado, pasta por empresa (<empresa_id>/<arquivo>).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documentos-rh', 'documentos-rh', false, 10485760,
  array['application/pdf', 'text/plain', 'text/markdown']
)
on conflict (id) do nothing;

create policy documentos_rh_arquivos on storage.objects for all to authenticated
  using (
    bucket_id = 'documentos-rh'
    and (storage.foldername(name))[1] = (select public.empresa_atual())::text
    and (select public.tenho_perfil('rh'))
  )
  with check (
    bucket_id = 'documentos-rh'
    and (storage.foldername(name))[1] = (select public.empresa_atual())::text
    and (select public.tenho_perfil('rh'))
  );
