-- Contas que só existem no esquema antigo (tabela usuario) e o que é preciso
-- para levá-las ao novo. Só leitura. Rode no SQL Editor do Supabase; o
-- resultado é uma única célula JSON, sem senha, sexo ou data de nascimento.

select jsonb_pretty(jsonb_build_object(
  'contas_antigas', (
    select jsonb_agg(jsonb_build_object(
      'id', u.id, 'nome', u.nome, 'email', u.email, 'papel', u.role, 'cargo', c.nome,
      'ativo', u.ativo, 'primeiro_acesso', u.first_login,
      'tem_login', exists (select 1 from auth.users a where a.id = u.auth_user_id),
      'lideres', (select jsonb_agg(l.email) from public.lider_liderado ll
                  join public.usuario l on l.id = ll.lider_id where ll.liderado_id = u.id)
    ) order by u.role, u.nome)
    from public.usuario u
    left join public.cargo c on c.id = u.id_cargo
    where not exists (select 1 from public.pessoas p where p.auth_user_id = u.auth_user_id)
  ),
  'empresas', (
    select jsonb_agg(jsonb_build_object(
      'id', e.id, 'nome', e.nome,
      'pessoas', (select count(*) from public.pessoas p where p.empresa_id = e.id),
      'times', (select jsonb_agg(t.nome) from public.times t where t.empresa_id = e.id)
    )) from public.empresas e
  ),
  'cargos_aprovados', (
    select jsonb_agg(distinct jsonb_build_object(
      'empresa', cg.empresa_id, 'cargo_id', cg.id, 'cargo', cg.nome, 'categoria_id', m.categoria_id, 'perfil_tecnico', ct.nome
    ))
    from public.cargos cg
    join public.modelos_cargo m on m.cargo_id = cg.id and m.status = 'aprovado'
    left join public.categorias ct on ct.id = m.categoria_id
  )
)) as resultado;
