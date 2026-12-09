-- Ciclos de avaliação trimestrais e notificações (ADR 0015; RF07, RF10, RF17).
-- Cada liderado tem um ciclo em andamento por vez: agendado -> aberto ->
-- autoavaliacao_feita -> concluido. Ao concluir, o próximo fica agendado para
-- 3 meses depois. Notificações só dentro da plataforma; quem cria é o banco
-- (gatilhos, funções do líder e a rotina diária). Cada pessoa lê e marca como
-- lidas só as próprias.

-- 1. Tabelas -------------------------------------------------------------------

create table public.ciclos_avaliacao (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  time_id uuid not null references public.times (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  lider_id uuid references public.pessoas (id) on delete set null,
  ciclo text not null,
  abre_em date not null,
  prazo_em date not null,
  status text not null default 'agendado' check (status in ('agendado', 'aberto', 'autoavaliacao_feita', 'concluido')),
  proxima_em date,
  concluido_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (pessoa_id, ciclo)
);

create index ciclos_avaliacao_time_status_idx on public.ciclos_avaliacao (time_id, status);
create index ciclos_avaliacao_status_abre_idx on public.ciclos_avaliacao (status, abre_em);
create index ciclos_avaliacao_empresa_idx on public.ciclos_avaliacao (empresa_id);
create index ciclos_avaliacao_lider_idx on public.ciclos_avaliacao (lider_id);
-- Um ciclo em andamento por pessoa.
create unique index ciclos_avaliacao_um_em_andamento_idx on public.ciclos_avaliacao (pessoa_id) where status <> 'concluido';

create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  tipo text not null,
  titulo text not null,
  texto text not null,
  link text,
  -- Identifica o aviso para não repetir (ex.: lembrete do mesmo ciclo).
  chave text,
  criada_em timestamptz not null default now(),
  lida_em timestamptz
);

create index notificacoes_pessoa_idx on public.notificacoes (pessoa_id, criada_em desc);
create index notificacoes_empresa_idx on public.notificacoes (empresa_id);
create unique index notificacoes_chave_idx on public.notificacoes (pessoa_id, chave) where chave is not null;

-- Comentário opcional do líder para o liderado, junto da avaliação comportamental.
alter table public.avaliacoes_comportamentais add column comentario text check (char_length(comentario) <= 500);

-- 2. Acesso --------------------------------------------------------------------

alter table public.ciclos_avaliacao enable row level security;
alter table public.notificacoes enable row level security;

create policy ciclos_leitura on public.ciclos_avaliacao for select to authenticated
  using (pessoa_id = (select public.pessoa_atual()) or public.sou_lider_de(pessoa_id));

create policy notificacoes_leitura on public.notificacoes for select to authenticated
  using (pessoa_id = (select public.pessoa_atual()));
create policy notificacoes_marcar_lida on public.notificacoes for update to authenticated
  using (pessoa_id = (select public.pessoa_atual()))
  with check (pessoa_id = (select public.pessoa_atual()));

grant select on public.ciclos_avaliacao to authenticated;
grant select on public.notificacoes to authenticated;
-- A pessoa só muda a data de leitura; o resto é do banco.
grant update (lida_em) on public.notificacoes to authenticated;

-- 3. Funções de apoio ----------------------------------------------------------

create function public.codigo_do_ciclo(p_data date)
returns text
language sql immutable
as $$
  select to_char(p_data, 'YYYY') || '-T' || extract(quarter from p_data)::int
$$;

-- Código livre para a pessoa: o do trimestre, ou com sufixo se já houver um.
create function public.codigo_livre_do_ciclo(p_pessoa uuid, p_data date, p_ignorar uuid default null)
returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_base text := public.codigo_do_ciclo(p_data);
  v_codigo text := v_base;
  v_n int := 1;
begin
  while exists (
    select 1 from public.ciclos_avaliacao
    where pessoa_id = p_pessoa and ciclo = v_codigo and (p_ignorar is null or id <> p_ignorar)
  ) loop
    v_n := v_n + 1;
    v_codigo := v_base || '-' || v_n;
  end loop;
  return v_codigo;
end
$$;

create function public.notificar(p_pessoa uuid, p_tipo text, p_titulo text, p_texto text, p_link text, p_chave text default null)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.notificacoes (empresa_id, pessoa_id, tipo, titulo, texto, link, chave)
  select p.empresa_id, p.id, p_tipo, p_titulo, p_texto, p_link, p_chave
  from public.pessoas p
  where p.id = p_pessoa
  on conflict (pessoa_id, chave) where chave is not null do nothing
$$;

revoke execute on function public.notificar(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.codigo_livre_do_ciclo(uuid, date, uuid) from public, anon, authenticated;

-- 4. Gatilhos ------------------------------------------------------------------

-- Liderado novo no time: o ciclo "inicial" abre na hora.
create function public.ciclo_inicial_do_liderado()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.papel = 'liderado' and not exists (select 1 from public.ciclos_avaliacao where pessoa_id = new.pessoa_id) then
    insert into public.ciclos_avaliacao (empresa_id, time_id, pessoa_id, lider_id, ciclo, abre_em, prazo_em, status)
    select new.empresa_id, new.time_id, new.pessoa_id, t.lider_id, 'inicial', current_date, current_date + 14, 'aberto'
    from public.times t where t.id = new.time_id;
    perform public.notificar(new.pessoa_id, 'ciclo_aberto', 'Hora da sua autoavaliação',
      'Marque o seu ponto de partida em Autoavaliação. Leva uns 5 minutos.', '/liderado/autoavaliacao', 'ciclo-inicial');
  end if;
  return new;
end
$$;

create trigger membros_time_ciclo_inicial after insert on public.membros_time
  for each row execute function public.ciclo_inicial_do_liderado();

-- Autoavaliação concluída: o ciclo avança e o líder é avisado.
create function public.autoavaliacao_concluida()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_lider uuid;
  v_nome text;
begin
  if new.status = 'concluida' and (tg_op = 'INSERT' or old.status is distinct from 'concluida') then
    update public.ciclos_avaliacao
      set status = 'autoavaliacao_feita'
      where pessoa_id = new.pessoa_id and ciclo = new.ciclo and status in ('agendado', 'aberto')
      returning lider_id into v_lider;
    if v_lider is not null then
      select nome into v_nome from public.pessoas where id = new.pessoa_id;
      perform public.notificar(v_lider, 'autoavaliacao_concluida', v_nome || ' concluiu a autoavaliação',
        v_nome || ' concluiu a autoavaliação. Faça a sua avaliação.', '/lider/avaliacoes/' || new.pessoa_id,
        'auto-' || new.pessoa_id || '-' || new.ciclo);
    end if;
  end if;
  return new;
end
$$;

create trigger autoavaliacoes_conclusao after insert or update of status on public.autoavaliacoes
  for each row execute function public.autoavaliacao_concluida();

-- Avaliação do líder concluída: o ciclo fecha, o próximo fica agendado para 3
-- meses depois e o liderado é avisado (com o comentário do líder, se houver).
create function public.avaliacao_comportamental_concluida()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ciclo public.ciclos_avaliacao;
  v_proxima date := (current_date + interval '3 months')::date;
begin
  if new.status = 'concluida' and (tg_op = 'INSERT' or old.status is distinct from 'concluida') then
    update public.ciclos_avaliacao
      set status = 'concluido', concluido_em = now(), proxima_em = v_proxima
      where pessoa_id = new.pessoa_id and ciclo = new.ciclo and status <> 'concluido'
      returning * into v_ciclo;
    if v_ciclo.id is not null then
      insert into public.ciclos_avaliacao (empresa_id, time_id, pessoa_id, lider_id, ciclo, abre_em, prazo_em, status)
      values (v_ciclo.empresa_id, v_ciclo.time_id, v_ciclo.pessoa_id, v_ciclo.lider_id,
        public.codigo_livre_do_ciclo(v_ciclo.pessoa_id, v_proxima), v_proxima, v_proxima + 14, 'agendado');
    end if;
    perform public.notificar(new.pessoa_id, 'avaliacao_concluida', 'Seu líder concluiu a avaliação',
      coalesce('Comentário do seu líder: ' || nullif(trim(new.comentario), ''),
        'A avaliação do ciclo ' || new.ciclo || ' foi concluída. A próxima abre em ' || to_char(v_proxima, 'DD/MM/YYYY') || '.'),
      '/liderado', 'aval-' || new.pessoa_id || '-' || new.ciclo);
  end if;
  return new;
end
$$;

create trigger avaliacoes_comportamentais_conclusao after insert or update of status on public.avaliacoes_comportamentais
  for each row execute function public.avaliacao_comportamental_concluida();

-- 5. Ações do líder ------------------------------------------------------------

-- "Abrir agora": abre o ciclo agendado (ou cria um) e avisa o liderado.
create function public.abrir_ciclo_agora(p_pessoa uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_ciclo public.ciclos_avaliacao;
begin
  if not public.sou_lider_de(p_pessoa) then
    raise exception 'Você não lidera essa pessoa.' using errcode = '42501';
  end if;
  update public.ciclos_avaliacao
    set status = 'aberto', abre_em = current_date, prazo_em = current_date + 14,
        ciclo = public.codigo_livre_do_ciclo(p_pessoa, current_date, id)
    where pessoa_id = p_pessoa and status = 'agendado'
    returning * into v_ciclo;
  if v_ciclo.id is null then
    if exists (select 1 from public.ciclos_avaliacao where pessoa_id = p_pessoa and status <> 'concluido') then
      raise exception 'Já existe um ciclo aberto para essa pessoa.' using errcode = 'P0001';
    end if;
    insert into public.ciclos_avaliacao (empresa_id, time_id, pessoa_id, lider_id, ciclo, abre_em, prazo_em, status)
    select m.empresa_id, m.time_id, m.pessoa_id, t.lider_id, public.codigo_livre_do_ciclo(p_pessoa, current_date),
      current_date, current_date + 14, 'aberto'
    from public.membros_time m join public.times t on t.id = m.time_id
    where m.pessoa_id = p_pessoa and m.papel = 'liderado'
    limit 1
    returning * into v_ciclo;
  end if;
  perform public.notificar(p_pessoa, 'ciclo_aberto', 'Novo ciclo de avaliação',
    'Faça a sua autoavaliação do ciclo ' || v_ciclo.ciclo || ' até ' || to_char(v_ciclo.prazo_em, 'DD/MM') || '.',
    '/liderado/autoavaliacao', 'ciclo-' || v_ciclo.ciclo);
end
$$;

-- Mudar a data da próxima avaliação (hoje ou depois; hoje abre na hora).
create function public.mudar_data_do_ciclo(p_pessoa uuid, p_data date)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.sou_lider_de(p_pessoa) then
    raise exception 'Você não lidera essa pessoa.' using errcode = '42501';
  end if;
  if p_data < current_date then
    raise exception 'Escolha hoje ou uma data futura.' using errcode = '22007';
  end if;
  if p_data = current_date then
    perform public.abrir_ciclo_agora(p_pessoa);
    return;
  end if;
  update public.ciclos_avaliacao
    set abre_em = p_data, prazo_em = p_data + 14, ciclo = public.codigo_livre_do_ciclo(p_pessoa, p_data, id)
    where pessoa_id = p_pessoa and status = 'agendado';
  if not found then
    raise exception 'Não há avaliação agendada para essa pessoa.' using errcode = 'P0002';
  end if;
  update public.ciclos_avaliacao set proxima_em = p_data
    where id = (select id from public.ciclos_avaliacao where pessoa_id = p_pessoa and status = 'concluido' order by concluido_em desc limit 1);
end
$$;

revoke execute on function public.abrir_ciclo_agora(uuid) from public, anon;
revoke execute on function public.mudar_data_do_ciclo(uuid, date) from public, anon;
grant execute on function public.abrir_ciclo_agora(uuid) to authenticated;
grant execute on function public.mudar_data_do_ciclo(uuid, date) to authenticated;

-- 6. Rotina diária -------------------------------------------------------------

create function public.rotina_diaria_de_avaliacoes()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_semana text := to_char(current_date, 'IYYY-IW');
begin
  -- Abre os ciclos que chegaram na data.
  for r in
    update public.ciclos_avaliacao set status = 'aberto'
    where status = 'agendado' and abre_em <= current_date
    returning pessoa_id, ciclo, prazo_em
  loop
    perform public.notificar(r.pessoa_id, 'ciclo_aberto', 'Novo ciclo de avaliação',
      'Faça a sua autoavaliação do ciclo ' || r.ciclo || ' até ' || to_char(r.prazo_em, 'DD/MM') || '.',
      '/liderado/autoavaliacao', 'ciclo-' || r.ciclo);
  end loop;

  -- Liderado: lembrete depois de 5 dias sem autoavaliação.
  for r in select pessoa_id, ciclo, prazo_em from public.ciclos_avaliacao where status = 'aberto' and abre_em <= current_date - 5 loop
    perform public.notificar(r.pessoa_id, 'lembrete_autoavaliacao', 'Sua autoavaliação está esperando',
      'O ciclo ' || r.ciclo || ' fecha em ' || to_char(r.prazo_em, 'DD/MM') || '. Leva uns 5 minutos.',
      '/liderado/autoavaliacao', 'lembrete-' || r.ciclo);
  end loop;

  -- Líder: avaliação pendente há 7 dias.
  for r in
    select c.lider_id, c.pessoa_id, c.ciclo, p.nome
    from public.ciclos_avaliacao c
    join public.autoavaliacoes a on a.pessoa_id = c.pessoa_id and a.ciclo = c.ciclo
    join public.pessoas p on p.id = c.pessoa_id
    where c.status = 'autoavaliacao_feita' and c.lider_id is not null and a.concluida_em <= now() - interval '7 days'
  loop
    perform public.notificar(r.lider_id, 'avaliacao_pendente', 'Avaliação pendente há 7 dias',
      'A avaliação de ' || r.nome || ' no ciclo ' || r.ciclo || ' está esperando por você.',
      '/lider/avaliacoes/' || r.pessoa_id, 'pendente-' || r.pessoa_id || '-' || r.ciclo);
  end loop;

  -- Líder: avaliações que abrem nesta semana.
  for r in
    select c.lider_id, count(*) as quantas
    from public.ciclos_avaliacao c
    where c.status = 'agendado' and c.lider_id is not null and c.abre_em between current_date and current_date + 7
    group by c.lider_id
  loop
    perform public.notificar(r.lider_id, 'avaliacoes_da_semana', 'Avaliações desta semana',
      r.quantas || case when r.quantas = 1 then ' avaliação abre' else ' avaliações abrem' end || ' nos próximos 7 dias.',
      '/lider/avaliacoes', 'semana-' || v_semana);
  end loop;

  -- Líder: desenvolvimento parado (etapa sem avanço há 14 dias), uma vez por semana (RF17).
  for r in
    select t.lider_id, e.id as etapa_id, e.pessoa_id, e.tecnologia, p.nome
    from public.etapas e
    join public.membros_time m on m.pessoa_id = e.pessoa_id and m.papel = 'liderado'
    join public.times t on t.id = m.time_id
    join public.pessoas p on p.id = e.pessoa_id
    where e.status = 'ativa' and e.ultimo_avanco_em < now() - interval '14 days'
  loop
    perform public.notificar(r.lider_id, 'desenvolvimento_parado', 'Desenvolvimento parado',
      'A etapa de ' || r.tecnologia || ' de ' || r.nome || ' está sem avanço há mais de 14 dias.',
      '/lider/time/' || r.pessoa_id, 'parado-' || r.etapa_id || '-' || v_semana);
  end loop;
end
$$;

revoke execute on function public.rotina_diaria_de_avaliacoes() from public, anon, authenticated;

-- 7. Ciclos dos liderados que já existem ---------------------------------------

insert into public.ciclos_avaliacao (empresa_id, time_id, pessoa_id, lider_id, ciclo, abre_em, prazo_em, status, concluido_em)
select m.empresa_id, m.time_id, m.pessoa_id, t.lider_id, 'inicial', current_date, current_date + 14,
  case
    when ac.status = 'concluida' then 'concluido'
    when aa.status = 'concluida' then 'autoavaliacao_feita'
    else 'aberto'
  end,
  case when ac.status = 'concluida' then coalesce(ac.concluida_em, now()) end
from public.membros_time m
join public.times t on t.id = m.time_id
left join public.autoavaliacoes aa on aa.pessoa_id = m.pessoa_id and aa.ciclo = 'inicial'
left join public.avaliacoes_comportamentais ac on ac.pessoa_id = m.pessoa_id and ac.ciclo = 'inicial'
where m.papel = 'liderado'
on conflict (pessoa_id, ciclo) do nothing;

update public.ciclos_avaliacao
  set proxima_em = (concluido_em::date + interval '3 months')::date
  where status = 'concluido' and proxima_em is null;

insert into public.ciclos_avaliacao (empresa_id, time_id, pessoa_id, lider_id, ciclo, abre_em, prazo_em, status)
select c.empresa_id, c.time_id, c.pessoa_id, c.lider_id, public.codigo_do_ciclo(c.proxima_em), c.proxima_em, c.proxima_em + 14, 'agendado'
from public.ciclos_avaliacao c
where c.status = 'concluido' and c.ciclo = 'inicial'
on conflict do nothing;

-- 8. Rotina diária no pg_cron (8h de Brasília). Sem pg_cron, a migração segue
--    e a rotina pode ser chamada à mão: select public.rotina_diaria_de_avaliacoes();
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('orbitta-rotina-diaria-avaliacoes', '0 11 * * *', 'select public.rotina_diaria_de_avaliacoes()');
exception when others then
  raise notice 'pg_cron indisponível (%); rode a rotina diária à mão.', sqlerrm;
end $$;
