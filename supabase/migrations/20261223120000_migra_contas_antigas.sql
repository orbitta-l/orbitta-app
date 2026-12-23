-- Leva ao cadastro novo (pessoas, perfis, times) cinco contas fictícias que só
-- existiam no esquema antigo (usuario, lider_liderado): a líder Ana Silva e
-- quatro liderados. A lista é explícita: o esquema antigo tem contas de pessoas
-- reais, que não entram (ADR 0007).
--
-- O login não muda: cada pessoa aponta para o mesmo usuário do Auth. As notas
-- antigas ficam onde estão, porque maturidade só sobe com evidência que tem
-- origem e link. Nada é alterado nas tabelas antigas, usadas pela release-1.0.
--
-- Pode rodar mais de uma vez sem duplicar. Se faltar conta, empresa ou cargo,
-- para com erro e não grava nada.

do $$
declare
  v_empresa constant uuid := '18633d81-00e7-4133-8952-9fc6229e26b5'; -- Nebulosa Tecnologia
  v_emails constant text[] := array[
    'ana.lider@gmail.com', 'anildo@gmail.com', 'beatriz@gmail.com', 'jao.santos@gmail.com', 'silvaney@gmail.com'
  ];
  v_faltando text;
  v_lider uuid;
  v_time uuid;
begin
  if not exists (select 1 from public.empresas where id = v_empresa) then
    raise exception 'Empresa % não encontrada.', v_empresa;
  end if;

  select string_agg(e, ', ') into v_faltando
  from unnest(v_emails) e
  where not exists (
    select 1 from public.usuario u join auth.users a on a.id = u.auth_user_id where lower(u.email) = e
  );
  if v_faltando is not null then
    raise exception 'Contas antigas sem cadastro ou sem login: %', v_faltando;
  end if;

  -- Liderado sem cargo aprovado entraria sem conseguir fazer a autoavaliação.
  select string_agg(n, ', ') into v_faltando
  from unnest(array['Estagiário de Desenvolvimento', 'Especialista I']) n
  where not exists (
    select 1 from public.cargos c
    join public.modelos_cargo m on m.cargo_id = c.id and m.status = 'aprovado'
    where c.empresa_id = v_empresa and c.nome = n
  );
  if v_faltando is not null then
    raise exception 'Cargos sem modelo aprovado: %', v_faltando;
  end if;

  -- A líder não passa pela troca de senha: na versão antiga essa marca não
  -- valia para líderes, e a senha atual dela já é a definitiva.
  insert into public.pessoas (empresa_id, auth_user_id, nome, email, vinculo, cargo_id, primeiro_acesso)
  select v_empresa, u.auth_user_id, trim(u.nome), lower(u.email),
    case when u.role::text = 'LIDERADO' then
      (case when ca.nome = 'Estagiário' then 'estagiario' else 'efetivo' end)::public.vinculo_tipo end,
    cn.id,
    u.role::text = 'LIDERADO' and coalesce(u.first_login, true)
  from public.usuario u
  left join public.cargo ca on ca.id = u.id_cargo
  left join public.cargos cn on u.role::text = 'LIDERADO' and cn.empresa_id = v_empresa
    and cn.nome = case ca.nome when 'Estagiário' then 'Estagiário de Desenvolvimento' else ca.nome end
  where lower(u.email) = any (v_emails)
  on conflict do nothing;

  insert into public.perfis (empresa_id, pessoa_id, perfil)
  select p.empresa_id, p.id, (case u.role::text when 'LIDER' then 'lider' else 'liderado' end)::public.perfil_tipo
  from public.usuario u
  join public.pessoas p on p.auth_user_id = u.auth_user_id
  where lower(u.email) = any (v_emails)
  on conflict do nothing;

  select p.id into v_lider
  from public.usuario u join public.pessoas p on p.auth_user_id = u.auth_user_id
  where lower(u.email) = 'ana.lider@gmail.com';

  select id into v_time from public.times where lider_id = v_lider order by criado_em limit 1;
  if v_time is null then
    insert into public.times (empresa_id, lider_id, nome)
    values (v_empresa, v_lider, 'Time da Ana Silva')
    returning id into v_time;
  end if;

  -- O gatilho de membros_time abre o ciclo inicial e avisa cada liderado.
  insert into public.membros_time (empresa_id, time_id, pessoa_id, papel)
  select v_empresa, v_time, p.id, 'liderado'
  from public.lider_liderado ll
  join public.usuario l on l.id = ll.lider_id and lower(l.email) = 'ana.lider@gmail.com'
  join public.usuario u on u.id = ll.liderado_id and lower(u.email) = any (v_emails)
  join public.pessoas p on p.auth_user_id = u.auth_user_id
  on conflict do nothing;
end
$$;
