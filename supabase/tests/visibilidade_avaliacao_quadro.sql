-- Testes da função única de visibilidade pode_ver() (RF02, PRD seção 3) para
-- os dados dos fluxos 4 e 5. Um caso permitido e um negado por linha da matriz.
-- Roda num banco qualquer do projeto e desfaz tudo no fim (rollback). Rodado
-- contra o banco remoto em 8/12/2026: 12 de 12 casos ok.

begin;

insert into auth.users (id, email, aud, role) values
 ('a0000000-0000-0000-0000-00000000000a','teste-lider@exemplo.invalid','authenticated','authenticated'),
 ('a0000000-0000-0000-0000-00000000000b','teste-ana@exemplo.invalid','authenticated','authenticated'),
 ('a0000000-0000-0000-0000-00000000000c','teste-outro@exemplo.invalid','authenticated','authenticated'),
 ('a0000000-0000-0000-0000-00000000000d','teste-rh@exemplo.invalid','authenticated','authenticated');
with e as (select id from public.empresas limit 1)
insert into public.pessoas (id, empresa_id, auth_user_id, nome, email) select * from (values
 ('b0000000-0000-0000-0000-00000000000a'::uuid,(select id from e),'a0000000-0000-0000-0000-00000000000a'::uuid,'Lider Teste','teste-lider@exemplo.invalid'),
 ('b0000000-0000-0000-0000-00000000000b'::uuid,(select id from e),'a0000000-0000-0000-0000-00000000000b'::uuid,'Ana Teste','teste-ana@exemplo.invalid'),
 ('b0000000-0000-0000-0000-00000000000c'::uuid,(select id from e),'a0000000-0000-0000-0000-00000000000c'::uuid,'Outro Teste','teste-outro@exemplo.invalid'),
 ('b0000000-0000-0000-0000-00000000000d'::uuid,(select id from e),'a0000000-0000-0000-0000-00000000000d'::uuid,'RH Teste','teste-rh@exemplo.invalid')) v;
insert into public.perfis (empresa_id, pessoa_id, perfil)
  select empresa_id, id, (case nome when 'Lider Teste' then 'lider' when 'RH Teste' then 'rh' else 'liderado' end)::public.perfil_tipo
  from public.pessoas where email like 'teste-%@exemplo.invalid';
insert into public.times (id, empresa_id, lider_id, nome)
  select 'c0000000-0000-0000-0000-00000000000a', empresa_id, id, 'Time Teste X' from public.pessoas where nome = 'Lider Teste';
insert into public.membros_time (empresa_id, time_id, pessoa_id)
  select empresa_id, 'c0000000-0000-0000-0000-00000000000a', id from public.pessoas where nome = 'Ana Teste';

create temp table resultado (caso text, esperado boolean, obtido boolean);
grant all on resultado to authenticated;
set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
insert into resultado values
 ('líder vê registros do liderado', true, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'registros')),
 ('líder vê maturidade do liderado', true, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'maturidade')),
 ('líder não vê registros de outro time', false, public.pode_ver('b0000000-0000-0000-0000-00000000000c', 'registros')),
 ('líder não vê maturidade de outro time', false, public.pode_ver('b0000000-0000-0000-0000-00000000000c', 'maturidade'));

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
insert into resultado values
 ('liderado vê os próprios registros', true, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'registros')),
 ('liderado não vê a própria maturidade sem pedir', false, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'maturidade')),
 ('liderado não vê a própria avaliação comportamental (pendente)', false, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'avaliacao_comportamental')),
 ('liderado não vê registros de colega', false, public.pode_ver('b0000000-0000-0000-0000-00000000000c', 'registros'));

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
insert into resultado values
 ('RH vê maturidade', true, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'maturidade')),
 ('RH vê avaliação comportamental', true, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'avaliacao_comportamental')),
 ('RH não vê registros (pendente)', false, public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'registros'));

select set_config('request.jwt.claims', '{}', true);
insert into resultado values
 ('sem login não vê nada', false, coalesce(public.pode_ver('b0000000-0000-0000-0000-00000000000b', 'registros'), false));

reset role;
select caso, esperado, obtido, esperado = obtido as ok from resultado;

rollback;
