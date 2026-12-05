-- Correção de emergência no banco atual (docs/plano-refatoracao.md, etapa 1).
-- Fecha as falhas encontradas no levantamento de 5/12/2026 sem mudar o
-- comportamento das telas: o site só usa as funções get_my_profile,
-- get_leader_dashboard_data, get_liderado_dashboard_data,
-- clear_first_login_flag e save_evaluation_transaction, sempre logado.

-- 1. Senhas legíveis guardadas em usuario.senha_hash.
--    O login real é do Supabase Auth; a coluna não tem uso.
alter table public.usuario drop column if exists senha_hash;

-- 2. Views que ignoravam as regras de acesso (nenhuma é usada pelo código).
drop view if exists public.v_member_breakdown;
drop view if exists public.v_team_competency_avg;
drop view if exists public.v_member_xy;
drop view if exists public.v_last_avaliacao;
drop view if exists public.latest_evaluation_ids;

-- 3. Objetos sem uso, alguns abertos sem login.
drop function if exists api.save_evaluation(bigint, bigint, character varying, jsonb);
drop function if exists public.get_leader_id_by_auth_uid(text);
drop table if exists public.auth_user_map;

-- 4. RLS nas tabelas que estavam abertas.
--    Catálogos: leitura para quem está logado; escrita só pelo backend.
alter table public.cargo enable row level security;
alter table public.categoria enable row level security;
alter table public.especializacao enable row level security;
alter table public.competencia enable row level security;
alter table public.template_competencia enable row level security;

create policy "catalogo_leitura_logado" on public.cargo
  for select to authenticated using (true);
create policy "catalogo_leitura_logado" on public.categoria
  for select to authenticated using (true);
create policy "catalogo_leitura_logado" on public.especializacao
  for select to authenticated using (true);
create policy "catalogo_leitura_logado" on public.competencia
  for select to authenticated using (true);
create policy "catalogo_leitura_logado" on public.template_competencia
  for select to authenticated using (true);

--    Sem acesso pelo navegador (sem políticas = tudo negado).
alter table public.resultado_categoria enable row level security;
alter table public.usuario_audit_duplicate_attempts enable row level security;

-- 5. Quem não fez login não acessa nenhuma tabela nem função.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;

revoke execute on all functions in schema public from public, anon;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon;

grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.get_leader_dashboard_data(bigint) to authenticated;
grant execute on function public.get_liderado_dashboard_data(bigint) to authenticated;
grant execute on function public.clear_first_login_flag(uuid) to authenticated;
grant execute on function public.save_evaluation_transaction(bigint, bigint, character varying, jsonb) to authenticated;
grant execute on function public.get_usuario_id_from_auth_uid_definer(uuid) to authenticated;

--    Permissões que a API não precisa.
revoke truncate, references, trigger on all tables in schema public from authenticated;

-- 6. Usuário logado não muda o próprio papel nem apaga o próprio perfil.
revoke insert, update, delete on public.usuario from authenticated;
grant update (nome) on public.usuario to authenticated;
drop policy if exists "Permitir que usuários deletem seu próprio perfil" on public.usuario;

-- 7. Primeiro acesso: só a própria pessoa limpa a marca.
create or replace function public.clear_first_login_flag(p_auth_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or auth.uid() <> p_auth_uid then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;

  update public.usuario
  set first_login = false
  where auth_user_id = auth.uid();
end;
$function$;

-- 8. Painel do líder: só o próprio líder lê os dados do time.
create or replace function public.get_leader_dashboard_data(p_leader_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
    liderado_ids bigint[];
    result_data jsonb;
begin
    if not exists (
        select 1 from public.usuario
        where id = p_leader_id and auth_user_id = auth.uid()
    ) then
        raise exception 'Acesso negado.' using errcode = '42501';
    end if;

    select array_agg(liderado_id)
    into liderado_ids
    from public.lider_liderado
    where lider_id = p_leader_id;

    if liderado_ids is null or array_length(liderado_ids, 1) = 0 then
        return jsonb_build_object(
            'liderados', '[]'::jsonb,
            'avaliacoes', '[]'::jsonb,
            'pontuacoes', '[]'::jsonb,
            'memberXYData', '[]'::jsonb
        );
    end if;

    with
    liderados_data as (
        select jsonb_agg(to_jsonb(u) - 'auth_user_id') as data
        from public.usuario u
        where u.id = any(liderado_ids)
    ),
    avaliacoes_data as (
        select jsonb_agg(to_jsonb(a) order by a.data_avaliacao desc) as data
        from public.avaliacao a
        where a.id_lider = p_leader_id
    ),
    pontuacoes_data as (
        select jsonb_agg(to_jsonb(p)) as data
        from public.pontuacao_avaliacao p
        where p.id_avaliacao in (select id from public.avaliacao where id_lider = p_leader_id)
    ),
    member_xy_data as (
        select jsonb_agg(json_build_object(
            'liderado_id', u.id,
            'x_tecnico', la.media_tecnica,
            'y_comp', la.media_comportamental,
            'quadrante', la.nivel_maturidade
        )) as data
        from public.usuario u
        left join (
            select distinct on (id_liderado)
                id_liderado, media_tecnica, media_comportamental, nivel_maturidade
            from public.avaliacao
            where id_liderado = any(liderado_ids)
            order by id_liderado, data_avaliacao desc
        ) la on u.id = la.id_liderado
        where u.id = any(liderado_ids)
    )
    select jsonb_build_object(
        'liderados', coalesce((select data from liderados_data), '[]'::jsonb),
        'avaliacoes', coalesce((select data from avaliacoes_data), '[]'::jsonb),
        'pontuacoes', coalesce((select data from pontuacoes_data), '[]'::jsonb),
        'memberXYData', coalesce((select data from member_xy_data), '[]'::jsonb)
    )
    into result_data;

    return result_data;
end;
$function$;

-- 9. Avaliação: só o líder do liderado grava, e com search_path fixo.
create or replace function public.save_evaluation_transaction(
    p_lider_id bigint,
    p_liderado_id bigint,
    p_cargo_ref character varying,
    p_payload jsonb
)
returns table(avaliacao_id bigint, maturidade character varying)
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_avaliacao_id bigint;
    v_x_tecnico numeric;
    v_y_comp numeric;
    v_quadrante character varying(2);
    comp_record jsonb;
    tech_block jsonb;
begin
    if not exists (
        select 1
        from public.lider_liderado ll
        join public.usuario u on u.id = ll.lider_id
        where ll.lider_id = p_lider_id
          and ll.liderado_id = p_liderado_id
          and u.auth_user_id = auth.uid()
    ) then
        raise exception 'Acesso negado.' using errcode = '42501';
    end if;

    select avg(cast(c->>'nota' as numeric)) into v_y_comp
    from jsonb_array_elements(p_payload->'comportamentais') as c;

    select avg(cast(c->>'nota' as numeric)) into v_x_tecnico
    from jsonb_array_elements(p_payload->'tecnicas') as tb,
         jsonb_array_elements(tb->'competencias') as c;

    v_quadrante := case
        when coalesce(v_x_tecnico, 0) <= 2.5 and coalesce(v_y_comp, 0) <= 2.5 then 'M1'
        when coalesce(v_x_tecnico, 0) <= 2.5 and coalesce(v_y_comp, 0) > 2.5 then 'M2'
        when coalesce(v_x_tecnico, 0) > 2.5 and coalesce(v_y_comp, 0) <= 2.5 then 'M3'
        else 'M4'
    end;

    insert into public.avaliacao (
        id_lider, id_liderado, cargo_referenciado,
        media_comportamental, media_tecnica, nivel_maturidade, data_avaliacao
    )
    values (
        p_lider_id, p_liderado_id, p_cargo_ref,
        coalesce(v_y_comp, 0), coalesce(v_x_tecnico, 0), v_quadrante,
        coalesce((p_payload->>'dataAvaliacao')::timestamp without time zone, now())
    )
    returning id into v_avaliacao_id;

    for comp_record in select * from jsonb_array_elements(p_payload->'comportamentais')
    loop
        insert into public.pontuacao_avaliacao (id_avaliacao, id_competencia, pontuacao, peso)
        values (
            v_avaliacao_id,
            cast(comp_record->>'competenciaId' as bigint),
            cast(comp_record->>'nota' as numeric),
            1
        );
    end loop;

    for tech_block in select * from jsonb_array_elements(p_payload->'tecnicas')
    loop
        for comp_record in select * from jsonb_array_elements(tech_block->'competencias')
        loop
            insert into public.pontuacao_avaliacao (id_avaliacao, id_competencia, pontuacao, peso)
            values (
                v_avaliacao_id,
                cast(comp_record->>'competenciaId' as bigint),
                cast(comp_record->>'nota' as numeric),
                null
            );
        end loop;
    end loop;

    return query select v_avaliacao_id, v_quadrante::character varying;
end;
$function$;
