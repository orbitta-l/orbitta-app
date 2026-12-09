-- Testes do registro do card (ADR 0014, RF04) no banco: um registro por card e
-- pessoa, escrita só pela Edge Function, leitura por pode_ver() e a função
-- colegas_do_time(). Um caso permitido e um negado em cada regra.
-- Roda num banco qualquer do projeto, depois da migração 20261209180000, e
-- desfaz tudo no fim (rollback). Resultado esperado: todas as linhas com ok = true.

begin;

insert into auth.users (id, email, aud, role) values
 ('a1000000-0000-0000-0000-00000000000a','teste-lider@exemplo.invalid','authenticated','authenticated'),
 ('a1000000-0000-0000-0000-00000000000b','teste-ana@exemplo.invalid','authenticated','authenticated'),
 ('a1000000-0000-0000-0000-00000000000c','teste-bruno@exemplo.invalid','authenticated','authenticated'),
 ('a1000000-0000-0000-0000-00000000000e','teste-outro@exemplo.invalid','authenticated','authenticated');
with e as (select id from public.empresas limit 1)
insert into public.pessoas (id, empresa_id, auth_user_id, nome, email) select * from (values
 ('b1000000-0000-0000-0000-00000000000a'::uuid,(select id from e),'a1000000-0000-0000-0000-00000000000a'::uuid,'Lider Teste','teste-lider@exemplo.invalid'),
 ('b1000000-0000-0000-0000-00000000000b'::uuid,(select id from e),'a1000000-0000-0000-0000-00000000000b'::uuid,'Ana Teste','teste-ana@exemplo.invalid'),
 ('b1000000-0000-0000-0000-00000000000c'::uuid,(select id from e),'a1000000-0000-0000-0000-00000000000c'::uuid,'Bruno Teste','teste-bruno@exemplo.invalid'),
 ('b1000000-0000-0000-0000-00000000000e'::uuid,(select id from e),'a1000000-0000-0000-0000-00000000000e'::uuid,'Outro Teste','teste-outro@exemplo.invalid')) v;
insert into public.perfis (empresa_id, pessoa_id, perfil)
  select empresa_id, id, (case nome when 'Lider Teste' then 'lider' else 'liderado' end)::public.perfil_tipo
  from public.pessoas where email like 'teste-%@exemplo.invalid';
insert into public.times (id, empresa_id, lider_id, nome)
  select 'c1000000-0000-0000-0000-00000000000a', empresa_id, id, 'Time Teste R' from public.pessoas where nome = 'Lider Teste';
insert into public.membros_time (empresa_id, time_id, pessoa_id)
  select empresa_id, 'c1000000-0000-0000-0000-00000000000a', id from public.pessoas where nome in ('Ana Teste', 'Bruno Teste');

insert into public.cards (id, empresa_id, time_id, chave_externa, url, titulo, status, responsavel_id)
  select 'd1000000-0000-0000-0000-00000000000a', empresa_id, 'c1000000-0000-0000-0000-00000000000a', 'TESTE-1',
    'https://exemplo.invalid/browse/TESTE-1', 'Card da Ana', 'concluido', 'b1000000-0000-0000-0000-00000000000b'
  from public.pessoas where nome = 'Ana Teste';

create temp table resultado (caso text, esperado boolean, obtido boolean);
grant all on resultado to authenticated;

-- Escrita pela Edge Function (papel de serviço): gravar e depois editar o mesmo registro.
insert into public.registros_card (empresa_id, card_id, time_id, pessoa_id, tecnologias, dificuldade, impedimento)
  select empresa_id, 'd1000000-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-00000000000b', '{Docker}', 4, 'nenhum'
  from public.pessoas where nome = 'Ana Teste'
  on conflict (card_id, pessoa_id) do update set dificuldade = excluded.dificuldade;
insert into public.registros_card (empresa_id, card_id, time_id, pessoa_id, tecnologias, dificuldade, impedimento)
  select empresa_id, 'd1000000-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-00000000000b', '{Docker}', 2, 'nenhum'
  from public.pessoas where nome = 'Ana Teste'
  on conflict (card_id, pessoa_id) do update set dificuldade = excluded.dificuldade, atualizado_em = now();
insert into resultado values
 ('editar atualiza o mesmo registro, sem duplicar', true,
   (select count(*) = 1 and min(dificuldade) = 2 from public.registros_card where card_id = 'd1000000-0000-0000-0000-00000000000a'));

-- Evidência de ajuda sem competência nem tecnologia é aceita; de card, não.
create temp table evidencia_aceita (tipo text, aceita boolean);
do $$
declare
  v_tipo text;
begin
  foreach v_tipo in array array['ajuda', 'card'] loop
    begin
      insert into public.evidencias (empresa_id, pessoa_id, tipo, forca, origem_tipo, origem_id, url_origem, descricao)
        select empresa_id, id, v_tipo, 2, 'card', 'd1000000-0000-0000-0000-00000000000a', 'https://exemplo.invalid/browse/TESTE-1', 'Teste'
        from public.pessoas where nome = 'Bruno Teste';
      insert into evidencia_aceita values (v_tipo, true);
    exception when check_violation then
      insert into evidencia_aceita values (v_tipo, false);
    end;
  end loop;
end $$;
insert into resultado values
 ('evidência de ajuda sem competência nem tecnologia é aceita', true, (select aceita from evidencia_aceita where tipo = 'ajuda')),
 ('evidência de card sem competência nem tecnologia é recusada', false, (select aceita from evidencia_aceita where tipo = 'card'));

set local role authenticated;

-- Ana (responsável pelo card).
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
insert into resultado values
 ('liderado lê o próprio registro', true, exists (select 1 from public.registros_card where card_id = 'd1000000-0000-0000-0000-00000000000a')),
 ('liderado lê o próprio card', true, exists (select 1 from public.cards where id = 'd1000000-0000-0000-0000-00000000000a')),
 ('colegas do time incluem o Bruno', true, exists (select 1 from public.colegas_do_time() where nome = 'Bruno Teste')),
 ('colegas do time não incluem a própria pessoa', false, exists (select 1 from public.colegas_do_time() where nome = 'Ana Teste')),
 ('colegas do time não incluem quem é de fora', false, exists (select 1 from public.colegas_do_time() where nome = 'Outro Teste'));

-- Escrita direta pelo RLS é negada, até no próprio card.
create temp table tentativa (permitido boolean);
grant all on tentativa to authenticated;
do $$
begin
  insert into public.registros_card (empresa_id, card_id, time_id, pessoa_id, tecnologias, dificuldade, impedimento)
    values ((select empresa_id from public.cards where id = 'd1000000-0000-0000-0000-00000000000a'),
      'd1000000-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-00000000000b', '{Docker}', 1, 'nenhum');
  insert into tentativa values (true);
exception when others then
  insert into tentativa values (false);
end $$;
insert into resultado values ('liderado não grava direto em registros_card', false, (select bool_or(permitido) from tentativa));

-- Outro liderado, de fora do time: não lê o registro nem o card da Ana.
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-00000000000e","role":"authenticated"}', true);
insert into resultado values
 ('outra pessoa não lê o registro da Ana', false, exists (select 1 from public.registros_card where card_id = 'd1000000-0000-0000-0000-00000000000a')),
 ('outra pessoa não lê o card da Ana', false, exists (select 1 from public.cards where id = 'd1000000-0000-0000-0000-00000000000a'));

-- Líder do time: lê o card concluído e o registro (base do contador de "concluídos sem registro").
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
insert into resultado values
 ('líder lê os cards concluídos do time', true, exists (select 1 from public.cards where id = 'd1000000-0000-0000-0000-00000000000a' and status = 'concluido')),
 ('líder lê o registro do liderado', true, exists (select 1 from public.registros_card where card_id = 'd1000000-0000-0000-0000-00000000000a'));

reset role;
select caso, esperado, obtido, esperado = obtido as ok from resultado;

rollback;
