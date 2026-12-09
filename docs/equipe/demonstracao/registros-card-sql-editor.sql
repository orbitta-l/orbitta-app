-- Registros prontos da demonstração (ADR 0014; PRD seção 7). Rode no SQL Editor
-- do Supabase depois da primeira sincronização do time Órion: os cards precisam
-- existir no ORBITTA, com título e responsável. Pode rodar de novo: atualiza os
-- mesmos registros, sem duplicar.
--
-- Depois de rodar, o líder clica "Sincronizar agora": a sincronização grava as
-- evidências dos registros que ainda não têm e recalcula desafios, trilhas e
-- maturidade.
--
-- O que os registros mostram:
--   desafio individual: Ana em Docker (3 cards com dificuldade 4 ou 5);
--   desafio do time: Jest (Bruno e Diego);
--   barreiras de 5 categorias, com o tempo travado de cada uma (uma ainda aberta,
--     no card em andamento da Elisa);
--   ajudas entre colegas: Carla ajudou Bruno e Diego em Jest, Íris ajudou Ana em Docker;
--   cards concluídos sem registro (Elisa, Felipe e Gabriel), para o lembrete do
--   líder, e um card a fazer da Ana, para ela registrar ao vivo.
-- Os temas das dificuldades 4 e 5 já vêm resumidos: o texto bruto não existe no seed.

with time_orion as (
  select id from public.times where nome = 'Órion' limit 1
),
dados (titulo, tecnologias, dificuldade, tema, impedimento, barreira_desde_dias, barreira_ate_dias, ajudas_nomes) as (
  values
    ('Configurar container do banco para testes locais', array['Docker', 'PostgreSQL']::text[], 4, 'volumes de dados no container', 'nenhum', null::int, null::int, array[]::text[]),
    ('Criar Dockerfile do serviço de notificações', array['Docker', 'Node.js']::text[], 5, 'rede entre containers', 'nenhum', null::int, null::int, array['Íris Costa']::text[]),
    ('Subir ambiente de homologação com docker compose', array['Docker']::text[], 4, 'variáveis de ambiente no compose', 'acesso_permissao', 9, 6, array[]::text[]),
    ('Ajustar layout da página de login', array['React']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Corrigir mensagens de validação do cadastro', array['React', 'TypeScript']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Testes unitários do carrinho de compras', array['Jest', 'TypeScript']::text[], 4, 'mock de serviço externo', 'nenhum', null::int, null::int, array[]::text[]),
    ('Testes do serviço de cupons', array['Jest']::text[], 5, 'testes que dependem de datas', 'nenhum', null::int, null::int, array['Carla Mendes']::text[]),
    ('Tela de histórico de pedidos', array['React']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Endpoint de listagem de pedidos', array['Node.js', 'PostgreSQL']::text[], 3, null::text, 'dependencia_outro_time', 12, 10, array[]::text[]),
    ('Paginação da lista de produtos', array['React', 'TypeScript']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Testes de integração da API de clientes', array['Jest', 'Node.js']::text[], 4, 'isolamento do banco nos testes', 'nenhum', null::int, null::int, array[]::text[]),
    ('Cobertura de testes do módulo de frete', array['Jest']::text[], 4, 'testes assíncronos', 'nenhum', null::int, null::int, array['Carla Mendes']::text[]),
    ('Endpoint de cálculo de frete', array['Node.js']::text[], 3, null::text, 'cliente_fornecedor', 8, 5, array[]::text[]),
    ('Migração da tabela de endereços', array['PostgreSQL']::text[], 3, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Corrigir fuso horário do relatório de vendas', array['Node.js']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Estrutura de testes do projeto com Jest', array['Jest', 'TypeScript']::text[], 1, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Testes do fluxo de checkout', array['Jest', 'React']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Padronizar mocks dos testes', array['Jest']::text[], 1, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Componente de resumo do pedido', array['React', 'TypeScript']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Rodar os testes a cada merge', array['Jest', 'Git']::text[], 2, null::text, 'ambiente_fora_do_ar', 4, 3, array[]::text[]),
    ('Protótipo da tela de boas-vindas', array['Figma']::text[], 3, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Implementar tela de boas-vindas', array['React', 'TypeScript']::text[], 3, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Acessibilidade do menu principal', array['React']::text[], 3, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Ajustar cores do tema escuro', array['React', 'Figma']::text[], 2, null::text, 'acesso_permissao', 2, null::int, array[]::text[]),
    ('API de autenticação com tokens', array['Node.js', 'TypeScript']::text[], 3, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Índices para as consultas de pedidos', array['PostgreSQL']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Fila de envio de e-mails', array['Node.js']::text[], 3, null::text, 'rede_infraestrutura', 6, 2, array[]::text[]),
    ('Revisar consultas lentas do relatório', array['PostgreSQL']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Consultas do painel de vendas', array['PostgreSQL']::text[], 3, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('View de clientes ativos', array['PostgreSQL']::text[], 4, 'funções de janela', 'nenhum', null::int, null::int, array[]::text[]),
    ('Script de carga de dados de teste', array['Node.js', 'PostgreSQL']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Corrigir ordenação da lista de clientes', array['React']::text[], 2, null::text, 'ambiente_fora_do_ar', 3, 2, array[]::text[]),
    ('Arquitetura do serviço de notificações', array['Node.js', 'Docker']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Imagem base Docker para os serviços', array['Docker']::text[], 1, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Estratégia de cache da API', array['Node.js', 'PostgreSQL']::text[], 2, null::text, 'nenhum', null::int, null::int, array[]::text[]),
    ('Padronizar fluxo de branches', array['Git']::text[], 1, null::text, 'nenhum', null::int, null::int, array[]::text[])
),
alvo as (
  select
    c.id as card_id, c.empresa_id, c.time_id, c.responsavel_id as pessoa_id, d.*,
    coalesce((
      select array_agg(p.id)
      from public.pessoas p
      join public.membros_time m on m.pessoa_id = p.id and m.time_id = c.time_id
      where p.nome = any (d.ajudas_nomes)
    ), '{}') as ajudas
  from dados d
  join time_orion t on true
  join public.cards c on c.time_id = t.id and c.titulo = d.titulo
  where c.responsavel_id is not null
)
insert into public.registros_card (
  empresa_id, card_id, time_id, pessoa_id, tecnologias, dificuldade, tema_dificuldade,
  impedimento, impedimento_registrado, impedimento_desde, impedimento_ate, ajudas, atualizado_em
)
select
  empresa_id, card_id, time_id, pessoa_id, tecnologias, dificuldade, tema,
  impedimento,
  nullif(impedimento, 'nenhum'),
  case when barreira_desde_dias is null then null else now() - make_interval(days => barreira_desde_dias) end,
  case when barreira_ate_dias is null then null else now() - make_interval(days => barreira_ate_dias) end,
  ajudas,
  now()
from alvo
on conflict (card_id, pessoa_id) do update set
  tecnologias = excluded.tecnologias,
  dificuldade = excluded.dificuldade,
  tema_dificuldade = excluded.tema_dificuldade,
  impedimento = excluded.impedimento,
  impedimento_registrado = excluded.impedimento_registrado,
  impedimento_desde = excluded.impedimento_desde,
  impedimento_ate = excluded.impedimento_ate,
  ajudas = excluded.ajudas,
  atualizado_em = excluded.atualizado_em;

-- Conferência: 36 registros esperados. Linha com registrado = false indica
-- card que não chegou da sincronização ou responsável não ligado ao time.
select d.titulo, r.id is not null as registrado
from (values
  ('Configurar container do banco para testes locais'),
  ('Criar Dockerfile do serviço de notificações'),
  ('Subir ambiente de homologação com docker compose'),
  ('Ajustar layout da página de login'),
  ('Corrigir mensagens de validação do cadastro'),
  ('Testes unitários do carrinho de compras'),
  ('Testes do serviço de cupons'),
  ('Tela de histórico de pedidos'),
  ('Endpoint de listagem de pedidos'),
  ('Paginação da lista de produtos'),
  ('Testes de integração da API de clientes'),
  ('Cobertura de testes do módulo de frete'),
  ('Endpoint de cálculo de frete'),
  ('Migração da tabela de endereços'),
  ('Corrigir fuso horário do relatório de vendas'),
  ('Estrutura de testes do projeto com Jest'),
  ('Testes do fluxo de checkout'),
  ('Padronizar mocks dos testes'),
  ('Componente de resumo do pedido'),
  ('Rodar os testes a cada merge'),
  ('Protótipo da tela de boas-vindas'),
  ('Implementar tela de boas-vindas'),
  ('Acessibilidade do menu principal'),
  ('Ajustar cores do tema escuro'),
  ('API de autenticação com tokens'),
  ('Índices para as consultas de pedidos'),
  ('Fila de envio de e-mails'),
  ('Revisar consultas lentas do relatório'),
  ('Consultas do painel de vendas'),
  ('View de clientes ativos'),
  ('Script de carga de dados de teste'),
  ('Corrigir ordenação da lista de clientes'),
  ('Arquitetura do serviço de notificações'),
  ('Imagem base Docker para os serviços'),
  ('Estratégia de cache da API'),
  ('Padronizar fluxo de branches')
) d (titulo)
left join public.cards c on c.titulo = d.titulo
left join public.registros_card r on r.card_id = c.id
order by registrado, d.titulo;
