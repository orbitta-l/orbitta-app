-- 1. Migração: escada de carreira e perfis técnicos (supabase/migrations/20261208190000_escada_e_perfis.sql)
begin;
-- Escada de carreira e perfis técnicos (ADR 0009). O modelo de um cargo passa a
-- ser a soma de duas camadas, cada uma com versão e aprovação do RH:
--   1. escada de carreira: os degraus (Estagiário, Dev I, Dev II, Especialista I...)
--      e, para cada degrau, o peso (1 a 4) e o nível esperado (M1 a M4) de cada
--      comportamento; a rubrica de cada comportamento é uma régua única para a
--      escada inteira;
--   2. perfil técnico: uma categoria inteira (ex.: Desenvolvimento Web), com as
--      competências técnicas, o peso de cada uma e a rubrica. Um perfil marcado
--      como comum (ex.: Engenharia de Software) entra em todos os cargos.
-- Ao aprovar uma camada, compor_modelos() monta o modelo aprovado de cada
-- combinação degrau x perfil nas tabelas que já existem (modelos_cargo,
-- modelo_competencias, rubricas). Autoavaliação, avaliação comportamental e
-- maturidade continuam lendo o modelo aprovado como antes.

-- Cargos: quem criou o degrau. Os do RH têm prioridade; os da IA são sugestões.
alter table public.cargos
  add column criado_por text not null default 'rh' check (criado_por in ('rh', 'ia'));

-- Pessoas: perfil técnico (categoria) do liderado.
alter table public.pessoas
  add column categoria_id uuid references public.categorias (id) on delete set null;
create index on public.pessoas (categoria_id);

-- Modelos compostos: um por degrau x perfil técnico (categoria nula = sem perfil).
alter table public.modelos_cargo
  add column categoria_id uuid references public.categorias (id) on delete cascade,
  add column chave_composicao text,
  add column modelo_ia text;
create index on public.modelos_cargo (categoria_id);

alter table public.modelos_cargo drop constraint modelos_cargo_cargo_id_versao_key;
create unique index modelos_cargo_versao on public.modelos_cargo (cargo_id, categoria_id, versao) nulls not distinct;
drop index public.modelos_cargo_um_aprovado;
create unique index modelos_cargo_um_aprovado on public.modelos_cargo (cargo_id, categoria_id) nulls not distinct
  where status = 'aprovado';
drop index public.modelos_cargo_um_rascunho;
create unique index modelos_cargo_um_rascunho on public.modelos_cargo (cargo_id, categoria_id) nulls not distinct
  where status = 'rascunho';

alter table public.modelo_competencias drop constraint modelo_competencias_peso_check;
alter table public.modelo_competencias
  add constraint modelo_competencias_peso_check check (peso between 1 and 4),
  add column nivel_esperado text check (nivel_esperado in ('M1', 'M2', 'M3', 'M4'));

-- ---------- Camada 1: escada de carreira ----------

create table public.escadas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  versao integer not null,
  status text not null default 'rascunho' check (status in ('rascunho', 'aprovado', 'arquivado')),
  gerado_por_ia boolean not null default false,
  modelo_ia text,
  resumo text,
  aprovado_por uuid references public.pessoas (id) on delete set null,
  aprovado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (empresa_id, versao)
);
create unique index escadas_um_aprovado on public.escadas (empresa_id) where status = 'aprovado';
create unique index escadas_um_rascunho on public.escadas (empresa_id) where status = 'rascunho';

create table public.escada_degraus (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  escada_id uuid not null references public.escadas (id) on delete cascade,
  cargo_id uuid not null references public.cargos (id) on delete cascade,
  sfia_nivel smallint not null check (sfia_nivel between 1 and 7),
  nivel_tecnico_esperado text not null check (nivel_tecnico_esperado in ('M1', 'M2', 'M3', 'M4')),
  justificativa text,
  fontes jsonb not null default '[]'::jsonb,
  unique (escada_id, cargo_id)
);
create index on public.escada_degraus (empresa_id);
create index on public.escada_degraus (cargo_id);

create table public.escada_comportamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  escada_id uuid not null references public.escadas (id) on delete cascade,
  competencia_id uuid not null references public.competencias (id) on delete restrict,
  codigo_sfia text,
  ordem integer not null default 0,
  rubrica jsonb not null default '{}'::jsonb,
  fontes jsonb not null default '[]'::jsonb,
  unique (escada_id, competencia_id)
);
create index on public.escada_comportamentos (empresa_id);
create index on public.escada_comportamentos (competencia_id);

create table public.escada_pesos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  escada_id uuid not null references public.escadas (id) on delete cascade,
  cargo_id uuid not null references public.cargos (id) on delete cascade,
  competencia_id uuid not null references public.competencias (id) on delete restrict,
  peso smallint not null check (peso between 1 and 4),
  nivel_esperado text not null check (nivel_esperado in ('M1', 'M2', 'M3', 'M4')),
  justificativa text,
  unique (escada_id, cargo_id, competencia_id)
);
create index on public.escada_pesos (empresa_id);
create index on public.escada_pesos (cargo_id);
create index on public.escada_pesos (competencia_id);

-- ---------- Camada 2: perfis técnicos ----------

create table public.perfis_tecnicos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  categoria_id uuid not null references public.categorias (id) on delete cascade,
  versao integer not null,
  status text not null default 'rascunho' check (status in ('rascunho', 'aprovado', 'arquivado')),
  comum boolean not null default false,
  gerado_por_ia boolean not null default false,
  modelo_ia text,
  resumo text,
  aprovado_por uuid references public.pessoas (id) on delete set null,
  aprovado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (categoria_id, versao)
);
create index on public.perfis_tecnicos (empresa_id);
create unique index perfis_tecnicos_um_aprovado on public.perfis_tecnicos (categoria_id) where status = 'aprovado';
create unique index perfis_tecnicos_um_rascunho on public.perfis_tecnicos (categoria_id) where status = 'rascunho';

create table public.perfil_competencias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  perfil_id uuid not null references public.perfis_tecnicos (id) on delete cascade,
  competencia_id uuid not null references public.competencias (id) on delete restrict,
  peso smallint not null check (peso between 1 and 4),
  justificativa_peso text,
  fontes jsonb not null default '[]'::jsonb,
  rubrica jsonb not null default '{}'::jsonb,
  ordem integer not null default 0,
  unique (perfil_id, competencia_id)
);
create index on public.perfil_competencias (empresa_id);
create index on public.perfil_competencias (competencia_id);

-- ---------- Só o rascunho de cada camada é editável ----------

create function public.garantir_camada_rascunho()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_status text;
begin
  if tg_table_name = 'perfil_competencias' then
    select status into v_status from public.perfis_tecnicos where id = coalesce(new.perfil_id, old.perfil_id);
  else
    select status into v_status from public.escadas where id = coalesce(new.escada_id, old.escada_id);
  end if;

  if v_status is not null and v_status <> 'rascunho' then
    raise exception 'Esta versão já foi aprovada. Abra uma nova versão para editar.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger escada_degraus_so_rascunho before insert or update or delete on public.escada_degraus
  for each row execute function public.garantir_camada_rascunho();
create trigger escada_comportamentos_so_rascunho before insert or update or delete on public.escada_comportamentos
  for each row execute function public.garantir_camada_rascunho();
create trigger escada_pesos_so_rascunho before insert or update or delete on public.escada_pesos
  for each row execute function public.garantir_camada_rascunho();
create trigger perfil_competencias_so_rascunho before insert or update or delete on public.perfil_competencias
  for each row execute function public.garantir_camada_rascunho();

-- A composição grava os cards de um modelo novo antes de aprová-lo; ela liga
-- esta marca para a trava de "só rascunho" dos modelos deixar passar.
create or replace function public.garantir_modelo_rascunho()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_modelo uuid;
  v_status text;
begin
  if current_setting('orbitta.compondo', true) = 'on' then
    return coalesce(new, old);
  end if;

  if tg_table_name = 'modelo_competencias' then
    v_modelo := coalesce(new.modelo_cargo_id, old.modelo_cargo_id);
  else
    select mc.modelo_cargo_id into v_modelo
    from public.modelo_competencias mc
    where mc.id = coalesce(new.modelo_competencia_id, old.modelo_competencia_id);
  end if;

  select status into v_status from public.modelos_cargo where id = v_modelo;

  if v_status is not null and v_status <> 'rascunho' then
    raise exception 'Esta versão do modelo já foi aprovada. Edite um rascunho da próxima versão.'
      using errcode = '42501';
  end if;

  return coalesce(new, old);
end;
$$;

-- ---------- Composição: degrau x perfil vira o modelo aprovado ----------

create function public.compor_modelos(p_empresa uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_escada public.escadas;
  v_degrau record;
  v_perfil record;
  v_comuns uuid[];
  v_chave text;
  v_atual uuid;
  v_atual_chave text;
  v_modelo uuid;
  v_mc uuid;
  v_item record;
  v_compostos integer := 0;
begin
  select * into v_escada from public.escadas where empresa_id = p_empresa and status = 'aprovado';
  if v_escada.id is null then
    return 0;
  end if;

  select coalesce(array_agg(id order by id), '{}') into v_comuns
  from public.perfis_tecnicos where empresa_id = p_empresa and status = 'aprovado' and comum;

  perform set_config('orbitta.compondo', 'on', true);

  for v_degrau in
    select d.cargo_id, d.nivel_tecnico_esperado, c.nome
    from public.escada_degraus d join public.cargos c on c.id = d.cargo_id
    where d.escada_id = v_escada.id
  loop
    for v_perfil in
      select null::uuid as id, null::uuid as categoria_id, null::text as nome
      union all
      select p.id, p.categoria_id, cat.nome
      from public.perfis_tecnicos p join public.categorias cat on cat.id = p.categoria_id
      where p.empresa_id = p_empresa and p.status = 'aprovado' and not p.comum
    loop
      v_chave := v_escada.id::text || '|' || coalesce(v_perfil.id::text, '-') || '|' || array_to_string(v_comuns, ',');

      select id, chave_composicao into v_atual, v_atual_chave
      from public.modelos_cargo
      where cargo_id = v_degrau.cargo_id and categoria_id is not distinct from v_perfil.categoria_id and status = 'aprovado';
      if v_atual is not null and v_atual_chave = v_chave then
        continue;
      end if;

      insert into public.modelos_cargo (empresa_id, cargo_id, categoria_id, versao, status, gerado_por_ia, resumo, chave_composicao, modelo_ia)
      values (
        p_empresa, v_degrau.cargo_id, v_perfil.categoria_id,
        coalesce((select max(versao) from public.modelos_cargo
                  where cargo_id = v_degrau.cargo_id and categoria_id is not distinct from v_perfil.categoria_id), 0) + 1,
        'arquivado', v_escada.gerado_por_ia,
        v_degrau.nome || coalesce(' em ' || v_perfil.nome, '') || ': escada de carreira versão ' || v_escada.versao
          || coalesce(' e perfil técnico ' || v_perfil.nome, '') || '.',
        v_chave, v_escada.modelo_ia
      )
      returning id into v_modelo;

      -- Comportamentais: peso e nível esperado do degrau, régua única da escada.
      for v_item in
        select p.competencia_id, p.peso, p.nivel_esperado, p.justificativa, ec.fontes, ec.rubrica, ec.ordem
        from public.escada_pesos p
        join public.escada_comportamentos ec on ec.escada_id = p.escada_id and ec.competencia_id = p.competencia_id
        where p.escada_id = v_escada.id and p.cargo_id = v_degrau.cargo_id
      loop
        insert into public.modelo_competencias (empresa_id, modelo_cargo_id, competencia_id, peso, nivel_esperado, justificativa_peso, ordem, fontes)
        values (p_empresa, v_modelo, v_item.competencia_id, v_item.peso, v_item.nivel_esperado, v_item.justificativa, v_item.ordem, v_item.fontes)
        returning id into v_mc;
        insert into public.rubricas (empresa_id, modelo_competencia_id, nivel, acao_observavel)
        select p_empresa, v_mc, n, v_item.rubrica ->> n from unnest(array['M1', 'M2', 'M3', 'M4']) as n;
      end loop;

      -- Técnicas: perfil do cargo e perfis comuns, no nível técnico esperado do degrau.
      for v_item in
        select pc.competencia_id, pc.peso, pc.justificativa_peso, pc.fontes, pc.rubrica, pc.ordem
        from public.perfil_competencias pc
        where pc.perfil_id = any (v_comuns || coalesce(array[v_perfil.id], '{}'))
      loop
        v_mc := null;
        insert into public.modelo_competencias (empresa_id, modelo_cargo_id, competencia_id, peso, nivel_esperado, justificativa_peso, ordem, fontes)
        values (p_empresa, v_modelo, v_item.competencia_id, v_item.peso, v_degrau.nivel_tecnico_esperado, v_item.justificativa_peso, 100 + v_item.ordem, v_item.fontes)
        on conflict (modelo_cargo_id, competencia_id) do nothing
        returning id into v_mc;
        if v_mc is not null then
          insert into public.rubricas (empresa_id, modelo_competencia_id, nivel, acao_observavel)
          select p_empresa, v_mc, n, v_item.rubrica ->> n from unnest(array['M1', 'M2', 'M3', 'M4']) as n;
        end if;
      end loop;

      if v_atual is not null then
        update public.modelos_cargo set status = 'arquivado' where id = v_atual;
      end if;
      update public.modelos_cargo
      set status = 'aprovado', aprovado_por = public.pessoa_atual(), aprovado_em = now()
      where id = v_modelo;
      v_compostos := v_compostos + 1;
    end loop;
  end loop;

  perform set_config('orbitta.compondo', 'off', true);
  return v_compostos;
end;
$$;

revoke execute on function public.compor_modelos(uuid) from public, anon, authenticated;

-- Rubrica completa: os quatro níveis preenchidos.
create function public.rubrica_completa(p_rubrica jsonb)
returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(bool_and(btrim(coalesce(p_rubrica ->> n, '')) <> ''), false)
  from unnest(array['M1', 'M2', 'M3', 'M4']) as n;
$$;

create function public.aprovar_escada(p_escada uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_escada public.escadas;
  v_faltam integer;
begin
  select * into v_escada from public.escadas where id = p_escada;
  if v_escada.id is null or v_escada.empresa_id <> public.empresa_atual() or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  if v_escada.status <> 'rascunho' then
    raise exception 'Só um rascunho pode ser aprovado.';
  end if;
  if not exists (select 1 from public.escada_degraus where escada_id = p_escada) then
    raise exception 'A escada precisa de ao menos um degrau.';
  end if;
  if not exists (select 1 from public.escada_comportamentos where escada_id = p_escada) then
    raise exception 'A escada precisa de ao menos um comportamento.';
  end if;

  select count(*) into v_faltam from public.escada_comportamentos
  where escada_id = p_escada and not public.rubrica_completa(rubrica);
  if v_faltam > 0 then
    raise exception 'Há % comportamento(s) sem os quatro níveis da régua.', v_faltam;
  end if;

  select count(*) into v_faltam
  from public.escada_degraus d cross join public.escada_comportamentos ec
  where d.escada_id = p_escada and ec.escada_id = p_escada
    and not exists (select 1 from public.escada_pesos p
                    where p.escada_id = p_escada and p.cargo_id = d.cargo_id and p.competencia_id = ec.competencia_id);
  if v_faltam > 0 then
    raise exception 'Há % célula(s) da grade sem peso e nível esperado.', v_faltam;
  end if;

  update public.escadas set status = 'arquivado' where empresa_id = v_escada.empresa_id and status = 'aprovado';
  update public.escadas set status = 'aprovado', aprovado_por = public.pessoa_atual(), aprovado_em = now() where id = p_escada;
  -- Degraus sugeridos pela IA passam a fazer parte da carreira da empresa.
  update public.cargos set criado_por = 'rh'
  where id in (select cargo_id from public.escada_degraus where escada_id = p_escada) and criado_por = 'ia';

  return public.compor_modelos(v_escada.empresa_id);
end;
$$;

create function public.aprovar_perfil(p_perfil uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_perfil public.perfis_tecnicos;
  v_faltam integer;
begin
  select * into v_perfil from public.perfis_tecnicos where id = p_perfil;
  if v_perfil.id is null or v_perfil.empresa_id <> public.empresa_atual() or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  if v_perfil.status <> 'rascunho' then
    raise exception 'Só um rascunho pode ser aprovado.';
  end if;
  if not exists (select 1 from public.perfil_competencias where perfil_id = p_perfil) then
    raise exception 'O perfil precisa de ao menos uma competência.';
  end if;
  select count(*) into v_faltam from public.perfil_competencias where perfil_id = p_perfil and not public.rubrica_completa(rubrica);
  if v_faltam > 0 then
    raise exception 'Há % competência(s) sem os quatro níveis da rubrica.', v_faltam;
  end if;

  update public.perfis_tecnicos set status = 'arquivado' where categoria_id = v_perfil.categoria_id and status = 'aprovado';
  update public.perfis_tecnicos set status = 'aprovado', aprovado_por = public.pessoa_atual(), aprovado_em = now() where id = p_perfil;
  return public.compor_modelos(v_perfil.empresa_id);
end;
$$;

-- Abre um rascunho da próxima versão a partir da versão aprovada (ou devolve o rascunho que já existe).
create function public.nova_versao_escada(p_escada uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_origem public.escadas;
  v_nova uuid;
begin
  select * into v_origem from public.escadas where id = p_escada;
  if v_origem.id is null or v_origem.empresa_id <> public.empresa_atual() or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  select id into v_nova from public.escadas where empresa_id = v_origem.empresa_id and status = 'rascunho';
  if v_nova is not null then
    return v_nova;
  end if;

  insert into public.escadas (empresa_id, versao, status, gerado_por_ia, modelo_ia, resumo)
  values (v_origem.empresa_id, (select max(versao) + 1 from public.escadas where empresa_id = v_origem.empresa_id),
          'rascunho', v_origem.gerado_por_ia, v_origem.modelo_ia, v_origem.resumo)
  returning id into v_nova;

  insert into public.escada_degraus (empresa_id, escada_id, cargo_id, sfia_nivel, nivel_tecnico_esperado, justificativa, fontes)
  select empresa_id, v_nova, cargo_id, sfia_nivel, nivel_tecnico_esperado, justificativa, fontes
  from public.escada_degraus where escada_id = p_escada;
  insert into public.escada_comportamentos (empresa_id, escada_id, competencia_id, codigo_sfia, ordem, rubrica, fontes)
  select empresa_id, v_nova, competencia_id, codigo_sfia, ordem, rubrica, fontes
  from public.escada_comportamentos where escada_id = p_escada;
  insert into public.escada_pesos (empresa_id, escada_id, cargo_id, competencia_id, peso, nivel_esperado, justificativa)
  select empresa_id, v_nova, cargo_id, competencia_id, peso, nivel_esperado, justificativa
  from public.escada_pesos where escada_id = p_escada;
  return v_nova;
end;
$$;

create function public.nova_versao_perfil(p_perfil uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_origem public.perfis_tecnicos;
  v_novo uuid;
begin
  select * into v_origem from public.perfis_tecnicos where id = p_perfil;
  if v_origem.id is null or v_origem.empresa_id <> public.empresa_atual() or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  select id into v_novo from public.perfis_tecnicos where categoria_id = v_origem.categoria_id and status = 'rascunho';
  if v_novo is not null then
    return v_novo;
  end if;

  insert into public.perfis_tecnicos (empresa_id, categoria_id, versao, status, comum, gerado_por_ia, modelo_ia, resumo)
  values (v_origem.empresa_id, v_origem.categoria_id,
          (select max(versao) + 1 from public.perfis_tecnicos where categoria_id = v_origem.categoria_id),
          'rascunho', v_origem.comum, v_origem.gerado_por_ia, v_origem.modelo_ia, v_origem.resumo)
  returning id into v_novo;

  insert into public.perfil_competencias (empresa_id, perfil_id, competencia_id, peso, justificativa_peso, fontes, rubrica, ordem)
  select empresa_id, v_novo, competencia_id, peso, justificativa_peso, fontes, rubrica, ordem
  from public.perfil_competencias where perfil_id = p_perfil;
  return v_novo;
end;
$$;

-- Os modelos antigos (editor por cargo) passam a separar as versões por perfil técnico.
create or replace function public.aprovar_modelo(p_modelo uuid)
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
    and (select count(*) from public.rubricas r
         where r.modelo_competencia_id = mc.id and btrim(r.acao_observavel) <> '') < 4;
  if v_sem_rubrica > 0 then
    raise exception 'Há % competência(s) sem os quatro níveis da rubrica.', v_sem_rubrica;
  end if;

  update public.modelos_cargo set status = 'arquivado'
  where cargo_id = v_modelo.cargo_id and categoria_id is not distinct from v_modelo.categoria_id and status = 'aprovado';

  update public.modelos_cargo
  set status = 'aprovado', aprovado_por = public.pessoa_atual(), aprovado_em = now()
  where id = p_modelo;
end;
$$;

create or replace function public.nova_versao_modelo(p_modelo uuid)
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
  where cargo_id = v_origem.cargo_id and categoria_id is not distinct from v_origem.categoria_id and status = 'rascunho';
  if v_novo is not null then
    return v_novo;
  end if;

  insert into public.modelos_cargo (empresa_id, cargo_id, categoria_id, versao, status, gerado_por_ia, resumo)
  values (
    v_origem.empresa_id, v_origem.cargo_id, v_origem.categoria_id,
    (select max(versao) + 1 from public.modelos_cargo
     where cargo_id = v_origem.cargo_id and categoria_id is not distinct from v_origem.categoria_id),
    'rascunho', false, v_origem.resumo
  )
  returning id into v_novo;

  for v_card in select * from public.modelo_competencias where modelo_cargo_id = p_modelo loop
    insert into public.modelo_competencias (empresa_id, modelo_cargo_id, competencia_id, peso, nivel_esperado, justificativa_peso, ordem, fontes)
    values (v_card.empresa_id, v_novo, v_card.competencia_id, v_card.peso, v_card.nivel_esperado, v_card.justificativa_peso, v_card.ordem, v_card.fontes)
    returning id into v_novo_card;

    insert into public.rubricas (empresa_id, modelo_competencia_id, nivel, acao_observavel)
    select empresa_id, v_novo_card, nivel, acao_observavel
    from public.rubricas where modelo_competencia_id = v_card.id;
  end loop;

  return v_novo;
end;
$$;

revoke execute on function public.aprovar_escada(uuid), public.aprovar_perfil(uuid),
  public.nova_versao_escada(uuid), public.nova_versao_perfil(uuid) from public, anon;
grant execute on function public.aprovar_escada(uuid), public.aprovar_perfil(uuid),
  public.nova_versao_escada(uuid), public.nova_versao_perfil(uuid) to authenticated;

-- ---------- Acesso: toda a empresa lê (o líder vê como cada cargo é montado); o RH edita ----------

alter table public.escadas enable row level security;
alter table public.escada_degraus enable row level security;
alter table public.escada_comportamentos enable row level security;
alter table public.escada_pesos enable row level security;
alter table public.perfis_tecnicos enable row level security;
alter table public.perfil_competencias enable row level security;
revoke all on public.escadas, public.escada_degraus, public.escada_comportamentos, public.escada_pesos,
  public.perfis_tecnicos, public.perfil_competencias from anon;

create policy escadas_leitura on public.escadas for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy escadas_rh_cria on public.escadas for insert to authenticated
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho');
create policy escadas_rh_edita_rascunho on public.escadas for update to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho')
  with check (empresa_id = (select public.empresa_atual()) and status = 'rascunho');
create policy escadas_rh_descarta_rascunho on public.escadas for delete to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho');

create policy perfis_leitura on public.perfis_tecnicos for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy perfis_rh_cria on public.perfis_tecnicos for insert to authenticated
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho');
create policy perfis_rh_edita_rascunho on public.perfis_tecnicos for update to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho')
  with check (empresa_id = (select public.empresa_atual()) and status = 'rascunho');
create policy perfis_rh_descarta_rascunho on public.perfis_tecnicos for delete to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')) and status = 'rascunho');

create policy escada_degraus_leitura on public.escada_degraus for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy escada_degraus_rh on public.escada_degraus for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy escada_comportamentos_leitura on public.escada_comportamentos for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy escada_comportamentos_rh on public.escada_comportamentos for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy escada_pesos_leitura on public.escada_pesos for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy escada_pesos_rh on public.escada_pesos for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy perfil_competencias_leitura on public.perfil_competencias for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy perfil_competencias_rh on public.perfil_competencias for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

-- 2. Cargos: há duplicatas (Dev I, Dev II, Especialista I e II criados em 8/12 ao lado
-- dos antigos). Apaga só as duplicatas novas que estão vazias (sem pessoas e sem modelo)
-- e renomeia as antigas, que guardam o histórico dos modelos.
delete from public.cargos c
where c.nome in ('Dev I', 'Dev II', 'Especialista I', 'Especialista II')
  and not exists (select 1 from public.pessoas p where p.cargo_id = c.id)
  and not exists (select 1 from public.modelos_cargo m where m.cargo_id = c.id);

update public.cargos set nome = 'Dev I',
  descricao = 'Entrega funcionalidades de complexidade baixa e média com autonomia crescente.'
where nome = 'Desenvolvedor Júnior';
update public.cargos set nome = 'Dev II',
  descricao = 'Resolve problemas de média e alta complexidade com autonomia e orienta pessoas menos experientes.'
where nome = 'Desenvolvedor Pleno';
update public.cargos set nome = 'Especialista I',
  descricao = 'Define soluções técnicas de alta complexidade e é referência técnica para o time.'
where nome = 'Desenvolvedor Sênior';
update public.cargos set nome = 'Especialista II',
  descricao = 'Referência na área: influencia decisões técnicas do time e da empresa e desenvolve outras pessoas.'
where nome = 'Tech Lead';

-- Confere: deve listar 5 cargos (Estagiário, Dev I, Dev II, Especialista I, Especialista II).
select nome, nivel_ordem, criado_por from public.cargos order by nivel_ordem;
commit;
