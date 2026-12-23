-- Confere a migração 20261223120000 (contas antigas no cadastro novo). Roda no
-- banco do projeto depois dela e não grava nada.
-- Resultado esperado: todas as linhas com ok = true.

begin;

create temp table resultado (caso text, esperado text, obtido text);
grant all on resultado to authenticated;

insert into resultado
select 'cinco contas, cada uma com um perfil', '5', count(*)::text
from public.pessoas p join public.perfis pf on pf.pessoa_id = p.id
where p.email in ('ana.lider@gmail.com', 'anildo@gmail.com', 'beatriz@gmail.com', 'jao.santos@gmail.com', 'silvaney@gmail.com');

insert into resultado
select 'liderados com cargo de modelo aprovado e ciclo aberto', '4', count(distinct p.id)::text
from public.pessoas p
join public.modelos_cargo m on m.cargo_id = p.cargo_id and m.status = 'aprovado'
join public.ciclos_avaliacao c on c.pessoa_id = p.id
where p.email in ('anildo@gmail.com', 'beatriz@gmail.com', 'jao.santos@gmail.com', 'silvaney@gmail.com');

-- Como a Ana, pelo RLS.
select set_config('request.jwt.claims',
  json_build_object('sub', (select auth_user_id from public.pessoas where email = 'ana.lider@gmail.com'), 'role', 'authenticated')::text, true);
set local role authenticated;
insert into resultado values
 ('a Ana entra como líder', '["lider"]', public.minha_sessao() ->> 'perfis'),
 ('e sem troca de senha', 'false', public.minha_sessao() #>> '{pessoa,primeiro_acesso}'),
 ('e vê os quatro liderados do time', '4', (select count(*)::text from public.membros_time where papel = 'liderado'));
reset role;

select caso, esperado, obtido, esperado is not distinct from obtido as ok from resultado;

rollback;
