-- Testes dos materiais da etapa (vídeos, documentação, artigos e exercícios por
-- passo): leitura pela linha "Trilha e etapas" da matriz (a própria pessoa e o
-- líder do time), escrita só pelo papel de serviço. Um caso permitido e um
-- negado em cada regra.
-- Roda num banco qualquer do projeto, depois da migração 20261209230000, e
-- desfaz tudo no fim (rollback). Resultado esperado: todas as linhas com ok = true.

begin;

insert into auth.users (id, email, aud, role) values
 ('a2000000-0000-0000-0000-00000000000a','teste-lider@exemplo.invalid','authenticated','authenticated'),
 ('a2000000-0000-0000-0000-00000000000b','teste-ana@exemplo.invalid','authenticated','authenticated'),
 ('a2000000-0000-0000-0000-00000000000e','teste-outro@exemplo.invalid','authenticated','authenticated');
with e as (select id from public.empresas limit 1)
insert into public.pessoas (id, empresa_id, auth_user_id, nome, email) select * from (values
 ('b2000000-0000-0000-0000-00000000000a'::uuid,(select id from e),'a2000000-0000-0000-0000-00000000000a'::uuid,'Lider Teste','teste-lider@exemplo.invalid'),
 ('b2000000-0000-0000-0000-00000000000b'::uuid,(select id from e),'a2000000-0000-0000-0000-00000000000b'::uuid,'Ana Teste','teste-ana@exemplo.invalid'),
 ('b2000000-0000-0000-0000-00000000000e'::uuid,(select id from e),'a2000000-0000-0000-0000-00000000000e'::uuid,'Outro Teste','teste-outro@exemplo.invalid')) v;
insert into public.perfis (empresa_id, pessoa_id, perfil)
  select empresa_id, id, (case nome when 'Lider Teste' then 'lider' else 'liderado' end)::public.perfil_tipo
  from public.pessoas where email like 'teste-%@exemplo.invalid';
insert into public.times (id, empresa_id, lider_id, nome)
  select 'c2000000-0000-0000-0000-00000000000a', empresa_id, id, 'Time Teste M' from public.pessoas where nome = 'Lider Teste';
insert into public.membros_time (empresa_id, time_id, pessoa_id)
  select empresa_id, 'c2000000-0000-0000-0000-00000000000a', id from public.pessoas where nome = 'Ana Teste';

create temp table resultado (caso text, esperado boolean, obtido boolean);
grant all on resultado to authenticated;

-- Papel de serviço: conteúdo do tipo exercício, trilha, etapa com motivo e material.
create temp table exercicio_aceito (aceito boolean);
do $$
begin
  insert into public.conteudos (id, empresa_id, tecnologia, titulo, fornecedor, url, tipo)
    select 'e2000000-0000-0000-0000-00000000000a', empresa_id, 'Node.js', 'Exercício de teste', 'Teste', 'https://exemplo.invalid/exercicio', 'exercicio'
    from public.pessoas where nome = 'Ana Teste';
  insert into exercicio_aceito values (true);
exception when check_violation then
  insert into exercicio_aceito values (false);
end $$;
insert into resultado values ('conteúdo do tipo exercício é aceito', true, (select aceito from exercicio_aceito));

insert into public.trilhas (id, empresa_id, pessoa_id)
  select 'f2000000-0000-0000-0000-00000000000a', empresa_id, id from public.pessoas where nome = 'Ana Teste';
insert into public.etapas (id, empresa_id, trilha_id, pessoa_id, tecnologia, objetivo, motivo, origem, prioridade, passos)
  select 'f2000000-0000-0000-0000-0000000000e1', empresa_id, 'f2000000-0000-0000-0000-00000000000a', id, 'Node.js',
    'Objetivo de teste', 'Motivo de teste', 'necessidade', 2, '{"entender":"a","praticar":"b","aplicar":"c","comprovar":"d"}'
  from public.pessoas where nome = 'Ana Teste';
insert into public.etapa_conteudos (empresa_id, etapa_id, pessoa_id, conteudo_id, passo, ordem, foco, inicio_seg)
  select empresa_id, 'f2000000-0000-0000-0000-0000000000e1', id, 'e2000000-0000-0000-0000-00000000000a', 'praticar', 1, 'Foco de teste', 30
  from public.pessoas where nome = 'Ana Teste';

-- Passo fora da lista é recusado.
create temp table passo_aceito (aceito boolean);
do $$
begin
  insert into public.etapa_conteudos (empresa_id, etapa_id, pessoa_id, conteudo_id, passo, ordem)
    select empresa_id, 'f2000000-0000-0000-0000-0000000000e1', id, 'e2000000-0000-0000-0000-00000000000a', 'comprovar', 2
    from public.pessoas where nome = 'Ana Teste';
  insert into passo_aceito values (true);
exception when check_violation then
  insert into passo_aceito values (false);
end $$;
insert into resultado values ('material no passo comprovar é recusado', false, (select aceito from passo_aceito));

set local role authenticated;

-- Ana: lê os próprios materiais e o motivo da etapa; não grava.
select set_config('request.jwt.claims', '{"sub":"a2000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
insert into resultado values
 ('liderado lê os materiais da própria etapa', true, exists (select 1 from public.etapa_conteudos where etapa_id = 'f2000000-0000-0000-0000-0000000000e1')),
 ('liderado lê o motivo da própria etapa', true, exists (select 1 from public.etapas where id = 'f2000000-0000-0000-0000-0000000000e1' and motivo = 'Motivo de teste'));

create temp table tentativa (permitido boolean);
grant all on tentativa to authenticated;
do $$
begin
  insert into public.etapa_conteudos (empresa_id, etapa_id, pessoa_id, conteudo_id, passo, ordem)
    values ((select empresa_id from public.etapas where id = 'f2000000-0000-0000-0000-0000000000e1'),
      'f2000000-0000-0000-0000-0000000000e1', 'b2000000-0000-0000-0000-00000000000b', 'e2000000-0000-0000-0000-00000000000a', 'entender', 9);
  insert into tentativa values (true);
exception when others then
  insert into tentativa values (false);
end $$;
insert into resultado values ('liderado não grava direto em etapa_conteudos', false, (select bool_or(permitido) from tentativa));

-- Outro liderado, de fora do time: não lê.
select set_config('request.jwt.claims', '{"sub":"a2000000-0000-0000-0000-00000000000e","role":"authenticated"}', true);
insert into resultado values
 ('outra pessoa não lê os materiais da Ana', false, exists (select 1 from public.etapa_conteudos where etapa_id = 'f2000000-0000-0000-0000-0000000000e1'));

-- Líder do time: lê.
select set_config('request.jwt.claims', '{"sub":"a2000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
insert into resultado values
 ('líder lê os materiais da etapa do liderado', true, exists (select 1 from public.etapa_conteudos where etapa_id = 'f2000000-0000-0000-0000-0000000000e1'));

reset role;
select caso, esperado, obtido, esperado = obtido as ok from resultado;

rollback;
