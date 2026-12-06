-- Testes de acesso dos fluxos 1 a 3 (RH, primeiro acesso do líder, cadastro).
-- Rodar num banco local, nunca no de produção:
--   docker exec -i <container_db> psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/acesso_fluxos_rh_lider.sql
-- Tudo roda numa transação desfeita no fim. Uma falha interrompe com a mensagem do caso.

begin;

create function pg_temp.esperar(condicao boolean, caso text) returns void language plpgsql as $$
begin
  if condicao is distinct from true then raise exception 'FALHOU: %', caso; end if;
  raise notice 'ok: %', caso;
end $$;

create function pg_temp.deve_falhar(comando text, caso text) returns void language plpgsql as $$
begin
  execute comando;
  raise exception 'FALHOU (era para ser negado): %', caso;
exception when others then
  if sqlerrm like 'FALHOU%' then raise; end if;
  raise notice 'ok (negado): %', caso;
end $$;

create function pg_temp.entrar(p_auth uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_auth, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

grant execute on function pg_temp.esperar(boolean, text), pg_temp.deve_falhar(text, text),
  pg_temp.entrar(uuid) to authenticated, anon;

-- Contas de teste
insert into auth.users (id, email, aud, role, instance_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'rh@empresa-a.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000000a2', 'lider@empresa-a.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000000a3', 'liderado@empresa-a.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000000a4', 'outro-lider@empresa-a.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000000b1', 'rh@empresa-b.test', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');

select set_config('t.empresa_a', public.configurar_empresa('Empresa A', 'rh@empresa-a.test')::text, true);
select set_config('t.empresa_b', public.configurar_empresa('Empresa B', 'rh@empresa-b.test')::text, true);

-- Líderes e liderado, como as Edge Functions convidar-lider e criar-liderado gravam
insert into public.pessoas (id, empresa_id, auth_user_id, nome, email) values
  ('10000000-0000-0000-0000-0000000000a2', current_setting('t.empresa_a')::uuid, '00000000-0000-0000-0000-0000000000a2', 'Líder A', 'lider@empresa-a.test'),
  ('10000000-0000-0000-0000-0000000000a3', current_setting('t.empresa_a')::uuid, '00000000-0000-0000-0000-0000000000a3', 'Liderado A', 'liderado@empresa-a.test'),
  ('10000000-0000-0000-0000-0000000000a4', current_setting('t.empresa_a')::uuid, '00000000-0000-0000-0000-0000000000a4', 'Outro líder A', 'outro-lider@empresa-a.test');
insert into public.perfis (empresa_id, pessoa_id, perfil) values
  (current_setting('t.empresa_a')::uuid, '10000000-0000-0000-0000-0000000000a2', 'lider'),
  (current_setting('t.empresa_a')::uuid, '10000000-0000-0000-0000-0000000000a3', 'liderado'),
  (current_setting('t.empresa_a')::uuid, '10000000-0000-0000-0000-0000000000a4', 'lider');

-- ===== Fluxo 1: RH =====
select pg_temp.entrar('00000000-0000-0000-0000-0000000000a1');

select pg_temp.esperar((public.minha_sessao() -> 'perfis') = '["rh"]'::jsonb, 'RH vê o próprio perfil na sessão');
select pg_temp.esperar((select count(*) from public.empresas) = 1, 'RH vê só a própria empresa');
update public.empresas set missao = 'Formar pessoas' where id = current_setting('t.empresa_a')::uuid;
select pg_temp.esperar((select missao from public.empresas) = 'Formar pessoas', 'RH edita a missão');

insert into public.documentos_rh (empresa_id, titulo, arquivo_path, tipo_arquivo)
values (current_setting('t.empresa_a')::uuid, 'Cargos', current_setting('t.empresa_a') || '/cargos.pdf', 'application/pdf');
select pg_temp.esperar((select count(*) from public.documentos_rh) = 1, 'RH envia documento');

insert into public.cargos (id, empresa_id, nome, nivel_ordem, cbo_id)
values ('20000000-0000-0000-0000-000000000001', current_setting('t.empresa_a')::uuid, 'Desenvolvedor júnior', 2,
        (select id from public.referencias_publicas where tipo = 'cbo' and codigo = '2124-05'));
insert into public.competencias (id, empresa_id, nome, tipo)
values ('30000000-0000-0000-0000-000000000001', current_setting('t.empresa_a')::uuid, 'Testes automatizados', 'tecnica');
insert into public.modelos_cargo (id, empresa_id, cargo_id, versao, status)
values ('40000000-0000-0000-0000-000000000001', current_setting('t.empresa_a')::uuid, '20000000-0000-0000-0000-000000000001', 1, 'rascunho');
insert into public.modelo_competencias (id, empresa_id, modelo_cargo_id, competencia_id, peso, fontes)
values ('50000000-0000-0000-0000-000000000001', current_setting('t.empresa_a')::uuid, '40000000-0000-0000-0000-000000000001',
        '30000000-0000-0000-0000-000000000001', 2, '[{"tipo":"sfia","referencia":"TEST"}]');

select pg_temp.deve_falhar($$ select public.aprovar_modelo('40000000-0000-0000-0000-000000000001') $$,
  'aprovar modelo com rubrica incompleta');

insert into public.rubricas (empresa_id, modelo_competencia_id, nivel, acao_observavel)
select current_setting('t.empresa_a')::uuid, '50000000-0000-0000-0000-000000000001', n, ''
from unnest(array['M1', 'M2', 'M3', 'M4']) n;
select pg_temp.deve_falhar($$ select public.aprovar_modelo('40000000-0000-0000-0000-000000000001') $$,
  'aprovar modelo com rubrica em branco (card criado no editor)');

update public.rubricas set acao_observavel = 'ação ' || nivel
where modelo_competencia_id = '50000000-0000-0000-0000-000000000001';

update public.modelo_competencias set peso = 3 where id = '50000000-0000-0000-0000-000000000001';
select pg_temp.esperar((select peso from public.modelo_competencias where id = '50000000-0000-0000-0000-000000000001') = 3,
  'RH muda o peso no card do rascunho');
select pg_temp.deve_falhar($$ update public.modelo_competencias set peso = 7 where id = '50000000-0000-0000-0000-000000000001' $$,
  'peso fora de 1 a 3');

select public.aprovar_modelo('40000000-0000-0000-0000-000000000001');
select pg_temp.esperar((select status from public.modelos_cargo where id = '40000000-0000-0000-0000-000000000001') = 'aprovado',
  'RH aprova o modelo completo');
select pg_temp.deve_falhar($$ update public.modelo_competencias set peso = 1 where id = '50000000-0000-0000-0000-000000000001' $$,
  'editar card de versão aprovada');

select set_config('t.v2', public.nova_versao_modelo('40000000-0000-0000-0000-000000000001')::text, true);
select pg_temp.esperar((select versao from public.modelos_cargo where id = current_setting('t.v2')::uuid) = 2,
  'editar modelo aprovado abre a versão 2 em rascunho');
select pg_temp.esperar((select count(*) from public.rubricas r join public.modelo_competencias mc on mc.id = r.modelo_competencia_id
  where mc.modelo_cargo_id = current_setting('t.v2')::uuid) = 4, 'a versão 2 copia cards e rubricas');
select pg_temp.esperar(public.nova_versao_modelo('40000000-0000-0000-0000-000000000001') = current_setting('t.v2')::uuid,
  'pedir nova versão de novo devolve o mesmo rascunho');

update public.modelo_competencias set peso = 1 where modelo_cargo_id = current_setting('t.v2')::uuid;
select public.aprovar_modelo(current_setting('t.v2')::uuid);
select pg_temp.esperar((select status from public.modelos_cargo where id = '40000000-0000-0000-0000-000000000001') = 'arquivado',
  'aprovar a versão 2 arquiva a versão 1');
select pg_temp.esperar((select count(*) from public.modelos_cargo where status = 'aprovado') = 1, 'uma só versão valendo por cargo');

-- Hierarquia categoria > especialização > competência
select set_config('t.esp', public.garantir_especializacao('tecnica', 'Desenvolvimento Web', 'Backend')::text, true);
select pg_temp.esperar(
  public.garantir_especializacao('tecnica', 'desenvolvimento web', 'BACKEND') = current_setting('t.esp')::uuid,
  'garantir_especializacao reaproveita categoria e especialização sem diferenciar maiúsculas');
select pg_temp.esperar((select descricao from public.categorias where nome = 'Desenvolvimento Web') is not null,
  'categoria nova herda a descrição do catálogo base');
update public.competencias set especializacao_id = current_setting('t.esp')::uuid where id = '30000000-0000-0000-0000-000000000001';
select pg_temp.esperar((select count(*) from public.competencias where especializacao_id is not null) = 1, 'RH classifica a competência');
select pg_temp.esperar((select count(*) from public.catalogo_base) > 30, 'catálogo base está disponível');
select pg_temp.esperar(
  exists (select 1 from public.catalogo_base
          where categoria = 'Desenvolvimento Web' and especializacao = 'Backend' and competencia = 'Autenticação'),
  'catálogo base segue o padrão Desenvolvimento Web > Backend > Autenticação');
select pg_temp.esperar(
  not exists (select 1 from public.catalogo_base where array_length(regexp_split_to_array(competencia, '\s+'), 1) > 4),
  'competências do catálogo base têm nome curto (até 4 palavras)');

select pg_temp.esperar((select count(*) from public.pessoas) = 4, 'RH vê as pessoas da própria empresa');
select pg_temp.deve_falhar($$ select public.configurar_empresa('X', 'rh@empresa-a.test') $$, 'RH não chama configurar_empresa');
select pg_temp.deve_falhar($$ select count(*) from public.uso_ia $$, 'registro de uso da IA não é visível');
reset role;

-- ===== RH de outra empresa =====
select pg_temp.entrar('00000000-0000-0000-0000-0000000000b1');
select pg_temp.esperar((select count(*) from public.cargos) = 0, 'outra empresa não vê os cargos');
select pg_temp.esperar((select count(*) from public.documentos_rh) = 0, 'outra empresa não vê os documentos');
select pg_temp.esperar((select count(*) from public.categorias) = 0, 'outra empresa não vê as categorias');
select pg_temp.esperar((select count(*) from public.pessoas) = 1, 'outra empresa só vê a si mesma');
select pg_temp.deve_falhar($$ select public.aprovar_modelo('40000000-0000-0000-0000-000000000001') $$, 'outra empresa não aprova modelo');
reset role;

-- ===== Fluxo 2: primeiro acesso do líder =====
select pg_temp.entrar('00000000-0000-0000-0000-0000000000a2');
select pg_temp.esperar((public.minha_sessao() -> 'pessoa' ->> 'primeiro_acesso')::boolean, 'líder novo começa em primeiro acesso');
select public.concluir_primeiro_acesso();
select pg_temp.esperar(not (public.minha_sessao() -> 'pessoa' ->> 'primeiro_acesso')::boolean, 'líder conclui o primeiro acesso');

select pg_temp.esperar((select count(*) from public.cargos) = 1, 'líder lê os cargos da empresa');
select pg_temp.esperar((select count(*) from public.modelos_cargo where status = 'aprovado') = 1, 'líder lê o modelo aprovado');
select pg_temp.esperar((select count(*) from public.documentos_rh) = 0, 'líder não vê documentos do RH');
select pg_temp.deve_falhar($$ insert into public.cargos (empresa_id, nome, nivel_ordem)
  values (current_setting('t.empresa_a')::uuid, 'Cargo do líder', 1) $$, 'líder não cria cargo');
select pg_temp.esperar((select count(*) from public.categorias) = 1, 'líder lê a hierarquia de competências');
select pg_temp.deve_falhar($$ select public.garantir_especializacao('tecnica', 'Nova', 'Nova') $$, 'líder não cria categoria');

insert into public.times (id, empresa_id, lider_id, nome, projeto_externo)
values ('60000000-0000-0000-0000-000000000001', current_setting('t.empresa_a')::uuid, '10000000-0000-0000-0000-0000000000a2', 'Time Órbita', 'ORB');
select pg_temp.esperar((select count(*) from public.times) = 1, 'líder cria o próprio time');
select pg_temp.deve_falhar($$ insert into public.times (empresa_id, lider_id, nome)
  values (current_setting('t.empresa_a')::uuid, '10000000-0000-0000-0000-0000000000a4', 'Time alheio') $$,
  'líder não cria time em nome de outro líder');
select pg_temp.esperar((select count(*) from public.pessoas) = 1, 'líder sem liderados só vê a si mesmo');
reset role;

-- ===== Fluxo 3: cadastro de liderado (gravado pela Edge Function) =====
insert into public.membros_time (empresa_id, time_id, pessoa_id)
values (current_setting('t.empresa_a')::uuid, '60000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-0000000000a3');

select pg_temp.entrar('00000000-0000-0000-0000-0000000000a2');
select pg_temp.esperar((select count(*) from public.pessoas) = 2, 'líder vê o liderado do próprio time');
select pg_temp.esperar((select count(*) from public.membros_time) = 1, 'líder vê os membros do time');
select pg_temp.deve_falhar($$ insert into public.membros_time (empresa_id, time_id, pessoa_id)
  values (current_setting('t.empresa_a')::uuid, '60000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-0000000000a4') $$,
  'líder não grava membros direto (só pela Edge Function)');
reset role;

select pg_temp.entrar('00000000-0000-0000-0000-0000000000a4');
select pg_temp.esperar((select count(*) from public.pessoas) = 1, 'outro líder não vê liderado de outro time');
select pg_temp.esperar((select count(*) from public.times) = 0, 'outro líder não vê o time alheio');
reset role;

select pg_temp.entrar('00000000-0000-0000-0000-0000000000a3');
select pg_temp.esperar((select count(*) from public.pessoas) = 1, 'liderado só vê a si mesmo');
select pg_temp.esperar((select count(*) from public.times) = 1, 'liderado vê o próprio time');
update public.pessoas set nome = 'x' where id = '10000000-0000-0000-0000-0000000000a3';
select pg_temp.esperar((select nome from public.pessoas) = 'Liderado A', 'liderado não edita o próprio cadastro pela API');
reset role;

-- ===== Apagar o modelo de um cargo =====
-- O liderado A está no cargo Desenvolvedor júnior.
update public.pessoas set cargo_id = '20000000-0000-0000-0000-000000000001' where id = '10000000-0000-0000-0000-0000000000a3';

select pg_temp.entrar('00000000-0000-0000-0000-0000000000a1');
insert into public.cargos (id, empresa_id, nome, nivel_ordem)
values ('20000000-0000-0000-0000-000000000002', current_setting('t.empresa_a')::uuid, 'Estagiário', 1);
insert into public.modelos_cargo (id, empresa_id, cargo_id, versao, status)
values ('40000000-0000-0000-0000-000000000002', current_setting('t.empresa_a')::uuid, '20000000-0000-0000-0000-000000000002', 1, 'rascunho');
insert into public.modelo_competencias (id, empresa_id, modelo_cargo_id, competencia_id, peso, fontes)
values ('50000000-0000-0000-0000-000000000002', current_setting('t.empresa_a')::uuid, '40000000-0000-0000-0000-000000000002',
        '30000000-0000-0000-0000-000000000001', 2, '[{"tipo":"rh","referencia":"rh"}]');
insert into public.rubricas (empresa_id, modelo_competencia_id, nivel, acao_observavel)
select current_setting('t.empresa_a')::uuid, '50000000-0000-0000-0000-000000000002', n, 'ação ' || n
from unnest(array['M1', 'M2', 'M3', 'M4']) n;
select public.aprovar_modelo('40000000-0000-0000-0000-000000000002');
select public.nova_versao_modelo('40000000-0000-0000-0000-000000000002');
select pg_temp.deve_falhar($$ select public.apagar_modelo_do_cargo('20000000-0000-0000-0000-000000000001') $$,
  'não apaga o modelo de um cargo que tem liderados');
reset role;

select pg_temp.entrar('00000000-0000-0000-0000-0000000000b1');
select pg_temp.deve_falhar($$ select public.apagar_modelo_do_cargo('20000000-0000-0000-0000-000000000002') $$,
  'RH de outra empresa não apaga modelo');
reset role;

select pg_temp.entrar('00000000-0000-0000-0000-0000000000a2');
select pg_temp.deve_falhar($$ select public.apagar_modelo_do_cargo('20000000-0000-0000-0000-000000000002') $$,
  'líder não apaga modelo');
reset role;

select pg_temp.entrar('00000000-0000-0000-0000-0000000000a1');
select pg_temp.esperar(public.apagar_modelo_do_cargo('20000000-0000-0000-0000-000000000002') = 2,
  'RH apaga o modelo do cargo, com a versão aprovada e o rascunho');
select pg_temp.esperar(not exists (select 1 from public.modelos_cargo where cargo_id = '20000000-0000-0000-0000-000000000002'),
  'nenhuma versão do modelo sobra');
select pg_temp.esperar(not exists (select 1 from public.modelo_competencias where id = '50000000-0000-0000-0000-000000000002'),
  'os cards e as rubricas saem junto');
select pg_temp.esperar(exists (select 1 from public.cargos where id = '20000000-0000-0000-0000-000000000002'),
  'o cargo continua, pronto para um modelo novo');
select pg_temp.esperar(exists (select 1 from public.competencias where id = '30000000-0000-0000-0000-000000000001'),
  'a competência continua no catálogo da empresa');
reset role;

-- ===== Sem login =====
set local role anon;
select pg_temp.deve_falhar($$ select count(*) from public.pessoas $$, 'sem login não lê pessoas');
select pg_temp.deve_falhar($$ select count(*) from public.cargos $$, 'sem login não lê cargos');
select pg_temp.deve_falhar($$ select public.minha_sessao() $$, 'sem login não chama minha_sessao');
reset role;

rollback;
