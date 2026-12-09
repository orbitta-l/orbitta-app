-- Registro do card no ORBITTA (ADR 0014; PRD seção 4, RF03, RF04, RF15).
-- O Jira passa a fornecer só chave, link, título, responsável e status. O
-- liderado registra tecnologias, dificuldade, barreira e ajuda na tela Meus
-- cards, pela Edge Function registrar-card: o RLS só libera leitura.

-- 1. Cards: título, status (do statusCategory do Jira) e data de conclusão.
alter table public.cards
  add column titulo text,
  add column status text not null default 'a_fazer' check (status in ('a_fazer', 'em_andamento', 'concluido')),
  add column concluido_em timestamptz;

create index cards_responsavel_status_idx on public.cards (responsavel_id, status);

-- 2. Registros: nome novo, um por card e pessoa, atualizável. Saem as colunas
--    da leitura de texto (encontrado, válido, avisos) e a prioridade.
alter table public.registros_bloco rename to registros_card;

delete from public.registros_card where pessoa_id is null;

alter table public.registros_card
  drop constraint if exists registros_bloco_card_id_key,
  drop column bloco_encontrado,
  drop column bloco_valido,
  drop column avisos,
  drop column prioridade,
  alter column pessoa_id set not null,
  -- Colegas que ajudaram (pessoas do mesmo time); viram evidência para eles.
  add column ajudas uuid[] not null default '{}',
  -- Período da barreira (RF15): categoria do último período, início e fim.
  -- O fim chega quando a barreira volta para "nenhuma" ou o card é concluído.
  add column impedimento_registrado text check (impedimento_registrado in ('rede_infraestrutura', 'acesso_permissao',
    'ambiente_fora_do_ar', 'dependencia_outro_time', 'cliente_fornecedor', 'outro')),
  add column impedimento_desde timestamptz,
  add column impedimento_ate timestamptz,
  add column atualizado_em timestamptz not null default now();

alter table public.registros_card rename column lido_em to criado_em;

-- Registros já lidos guardam a categoria; o tempo fica sem medida.
update public.registros_card
  set impedimento_registrado = impedimento
  where impedimento is not null and impedimento <> 'nenhum';

create unique index registros_card_card_pessoa_idx on public.registros_card (card_id, pessoa_id);

-- Restrições e índices herdam o nome antigo da tabela: passam ao nome novo.
do $$
declare
  r record;
begin
  for r in
    select conname from pg_constraint
    where conrelid = 'public.registros_card'::regclass and conname like 'registros\_bloco%'
  loop
    execute format('alter table public.registros_card rename constraint %I to %I', r.conname, replace(r.conname, 'registros_bloco', 'registros_card'));
  end loop;
  for r in
    select indexname from pg_indexes
    where schemaname = 'public' and tablename = 'registros_card' and indexname like 'registros\_bloco%'
  loop
    execute format('alter index public.%I rename to %I', r.indexname, replace(r.indexname, 'registros_bloco', 'registros_card'));
  end loop;
end $$;

-- Escrita só pela Edge Function (cliente de serviço). A leitura continua com a
-- política registros_leitura (líder do time ou pode_ver(pessoa, 'registros')).
revoke insert, update, delete on public.registros_card from anon, authenticated;

-- 3. Evidência de ajuda: comportamental, sem tecnologia. Quando o modelo de
--    quem ajudou não tem competência de colaboração, fica sem competência.
do $$
declare
  r record;
begin
  for r in
    select conname from pg_constraint
    where conrelid = 'public.evidencias'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%competencia_id IS NOT NULL%tecnologia IS NOT NULL%'
  loop
    execute format('alter table public.evidencias drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.evidencias
  add constraint evidencias_competencia_tecnologia_ou_ajuda
  check (competencia_id is not null or tecnologia is not null or tipo = 'ajuda');

-- 4. Sincronizações: a contagem de textos válidos deixa de existir.
alter table public.sincronizacoes drop column blocos_validos;

-- 5. Colegas para a pergunta "Alguém te ajudou?": só id e nome de quem está
--    num time da pessoa atual. O RLS de pessoas não libera colegas ao liderado.
create function public.colegas_do_time()
returns table (id uuid, nome text)
language sql stable security definer set search_path = ''
as $$
  select distinct p.id, p.nome
  from public.membros_time eu
  join public.membros_time m on m.time_id = eu.time_id
  join public.pessoas p on p.id = m.pessoa_id
  where eu.pessoa_id = public.pessoa_atual()
    and m.pessoa_id <> public.pessoa_atual()
  order by p.nome
$$;

revoke execute on function public.colegas_do_time() from public, anon;
grant execute on function public.colegas_do_time() to authenticated;
