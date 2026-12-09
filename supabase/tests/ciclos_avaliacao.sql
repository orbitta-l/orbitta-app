-- Testes dos ciclos de avaliação trimestrais e das notificações (ADR 0015).
-- Roda num banco do projeto depois da migração 20261209200000, com ao menos um
-- modelo de cargo (o ambiente da demonstração tem), e desfaz tudo no fim.
-- Resultado esperado: todas as linhas com ok = true.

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
  select 'c2000000-0000-0000-0000-00000000000a', empresa_id, id, 'Time Teste C' from public.pessoas where nome = 'Lider Teste';

create temp table resultado (caso text, esperado boolean, obtido boolean);
grant all on resultado to authenticated;

-- Entrar no time abre o ciclo "inicial" e avisa a liderada.
insert into public.membros_time (empresa_id, time_id, pessoa_id)
  select empresa_id, 'c2000000-0000-0000-0000-00000000000a', id from public.pessoas where nome = 'Ana Teste';
insert into resultado values
 ('liderado novo ganha o ciclo inicial aberto', true,
   exists (select 1 from public.ciclos_avaliacao where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and ciclo = 'inicial' and status = 'aberto')),
 ('e recebe a notificação de ciclo aberto', true,
   exists (select 1 from public.notificacoes where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and tipo = 'ciclo_aberto'));

-- Autoavaliação concluída: o ciclo avança e o líder é avisado.
insert into public.autoavaliacoes (empresa_id, pessoa_id, modelo_cargo_id, ciclo, status, concluida_em)
  select empresa_id, id, (select id from public.modelos_cargo limit 1), 'inicial', 'concluida', now()
  from public.pessoas where nome = 'Ana Teste';
insert into resultado values
 ('autoavaliação concluída gera notificação para o líder', true,
   exists (select 1 from public.notificacoes where pessoa_id = 'b2000000-0000-0000-0000-00000000000a' and tipo = 'autoavaliacao_concluida'
     and texto like 'Ana Teste concluiu a autoavaliação. Faça a sua avaliação.')),
 ('o ciclo passa para autoavaliacao_feita', true,
   exists (select 1 from public.ciclos_avaliacao where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and ciclo = 'inicial' and status = 'autoavaliacao_feita'));

-- Avaliação do líder concluída: fecha o ciclo e agenda o próximo em 3 meses.
insert into public.avaliacoes_comportamentais (empresa_id, pessoa_id, lider_id, ciclo, status, concluida_em, comentario)
  select empresa_id, id, 'b2000000-0000-0000-0000-00000000000a', 'inicial', 'concluida', now(), 'Bom trimestre.'
  from public.pessoas where nome = 'Ana Teste';
insert into resultado values
 ('ciclo concluído', true,
   exists (select 1 from public.ciclos_avaliacao where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and ciclo = 'inicial' and status = 'concluido')),
 ('o próximo fica agendado para 3 meses depois', true,
   exists (select 1 from public.ciclos_avaliacao where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and status = 'agendado'
     and abre_em = (current_date + interval '3 months')::date and prazo_em = (current_date + interval '3 months')::date + 14)),
 ('a liderada recebe o comentário do líder', true,
   exists (select 1 from public.notificacoes where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and tipo = 'avaliacao_concluida' and texto like '%Bom trimestre.%'));

set local role authenticated;

-- A liderada não abre ciclo nem lê notificação de outra pessoa.
select set_config('request.jwt.claims', '{"sub":"a2000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
create temp table tentativa (permitido boolean);
grant all on tentativa to authenticated;
do $$
begin
  perform public.abrir_ciclo_agora('b2000000-0000-0000-0000-00000000000b');
  insert into tentativa values (true);
exception when others then
  insert into tentativa values (false);
end $$;
insert into resultado values
 ('liderado não abre o próprio ciclo', false, (select bool_or(permitido) from tentativa)),
 ('liderado lê as próprias notificações', true, exists (select 1 from public.notificacoes where tipo = 'avaliacao_concluida')),
 ('liderado não lê notificação do líder', false, exists (select 1 from public.notificacoes where tipo = 'autoavaliacao_concluida')),
 ('liderado lê o próprio ciclo', true, exists (select 1 from public.ciclos_avaliacao where status = 'agendado'));
update public.notificacoes set lida_em = now() where tipo = 'avaliacao_concluida';

-- Outra pessoa, de fora do time: não vê o ciclo da Ana.
select set_config('request.jwt.claims', '{"sub":"a2000000-0000-0000-0000-00000000000e","role":"authenticated"}', true);
insert into resultado values
 ('pessoa de fora não vê o ciclo da Ana', false, exists (select 1 from public.ciclos_avaliacao where pessoa_id = 'b2000000-0000-0000-0000-00000000000b'));

-- Líder: "Abrir agora" abre o ciclo agendado e avisa a liderada.
select set_config('request.jwt.claims', '{"sub":"a2000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select public.abrir_ciclo_agora('b2000000-0000-0000-0000-00000000000b');
insert into resultado values
 ('"Abrir agora" abre o ciclo', true,
   exists (select 1 from public.ciclos_avaliacao where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and status = 'aberto' and abre_em = current_date));

reset role;
insert into resultado values
 ('"Abrir agora" notifica a liderada', true,
   (select count(*) >= 2 from public.notificacoes where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and tipo = 'ciclo_aberto')),
 ('a liderada marcou a própria notificação como lida', true,
   exists (select 1 from public.notificacoes where pessoa_id = 'b2000000-0000-0000-0000-00000000000b' and tipo = 'avaliacao_concluida' and lida_em is not null));

select caso, esperado, obtido, esperado = obtido as ok from resultado;

rollback;
