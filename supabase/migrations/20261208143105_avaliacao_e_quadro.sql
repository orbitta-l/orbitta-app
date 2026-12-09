-- Fluxos 4 e 5 (docs/plano-implementacao.md, seções 6 e 7): primeira avaliação
-- (autoavaliação e avaliação comportamental), quadro do Jira, registros do
-- bloco, evidências, barreiras e maturidade.
--
-- Leitura: toda tabela com dado de pessoa passa por pode_ver(), a função única
-- que aplica a matriz de visibilidade do PRD (seção 3). Escrita: só pelas Edge
-- Functions (autoavaliacao, avaliacao-comportamental, sincronizar-jira).
--
-- Desvios do MER (modelo-de-dados.md): registros_bloco guarda as tecnologias
-- normalizadas em text[] (sem registro_tecnologias), porque tecnologias fora do
-- catálogo também contam para as barreiras; evidencias e barreiras guardam o
-- nome da tecnologia pelo mesmo motivo.

-- Catálogo global de tecnologias: normaliza apelidos e liga cada tecnologia às
-- competências do modelo pelo nome da competência (palavras sem acento).
create table public.tecnologias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  apelidos text[] not null default '{}',
  palavras_competencia text[] not null default '{}',
  criado_em timestamptz not null default now()
);

insert into public.tecnologias (nome, apelidos, palavras_competencia) values
  ('React', '{reactjs,react.js}', '{programacao,frontend,desenvolvimento web,interface}'),
  ('TypeScript', '{ts}', '{programacao,frontend,backend}'),
  ('JavaScript', '{js}', '{programacao,frontend}'),
  ('HTML e CSS', '{html,css,html5,css3}', '{programacao,frontend,interface}'),
  ('Node.js', '{node,nodejs}', '{programacao,backend,apis}'),
  ('Jest', '{}', '{teste,qualidade}'),
  ('PostgreSQL', '{postgres,postgre,psql}', '{banco de dados,dados,programacao}'),
  ('Docker', '{docker compose,docker-compose}', '{infraestrutura,implantacao,conteiner,devops,integracao continua,entrega continua}'),
  ('Git', '{github,gitlab}', '{versionamento,gestao de configuracao}'),
  ('Figma', '{}', '{design,experiencia do usuario,interface}'),
  ('Python', '{py}', '{programacao,dados}'),
  ('Java', '{}', '{programacao,backend}');

-- Autoavaliação em situações (RF07): perguntas geradas uma vez por modelo
-- aprovado e reaproveitadas por todos do mesmo cargo.
create table public.perguntas_autoavaliacao (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  modelo_cargo_id uuid not null references public.modelos_cargo (id) on delete cascade,
  competencia_id uuid not null references public.competencias (id) on delete cascade,
  ordem integer not null,
  situacao text not null,
  opcoes jsonb not null,
  gerada_por_ia boolean not null default false,
  criado_em timestamptz not null default now()
);

create table public.autoavaliacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  modelo_cargo_id uuid not null references public.modelos_cargo (id) on delete restrict,
  ciclo text not null default 'inicial',
  respostas jsonb not null default '[]'::jsonb,
  status text not null default 'pendente' check (status in ('pendente', 'concluida')),
  concluida_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (pessoa_id, ciclo)
);

-- Interesses (RF08): competência do catálogo da empresa ou tema livre.
create table public.interesses (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  competencia_id uuid references public.competencias (id) on delete cascade,
  tema_livre text,
  criado_em timestamptz not null default now(),
  check (competencia_id is not null or tema_livre is not null)
);

-- Avaliação comportamental (RF10): notas = [{competencia_id, nivel|null}];
-- nivel null é "ainda não observei" e não vira nota baixa.
create table public.avaliacoes_comportamentais (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  lider_id uuid references public.pessoas (id) on delete set null,
  ciclo text not null default 'inicial',
  rascunho_ia jsonb,
  notas jsonb not null default '[]'::jsonb,
  status text not null default 'pendente' check (status in ('pendente', 'concluida')),
  concluida_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (pessoa_id, ciclo)
);

-- Quadro: só a chave e o link do card (minimização), sem título nem descrição.
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  time_id uuid not null references public.times (id) on delete cascade,
  chave_externa text not null,
  url text not null,
  responsavel_id uuid references public.pessoas (id) on delete set null,
  atualizado_na_origem timestamptz,
  criado_em timestamptz not null default now(),
  unique (time_id, chave_externa)
);

-- O que foi extraído do bloco; o texto bruto não é guardado.
create table public.registros_bloco (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  card_id uuid not null unique references public.cards (id) on delete cascade,
  time_id uuid not null references public.times (id) on delete cascade,
  pessoa_id uuid references public.pessoas (id) on delete cascade,
  prioridade text check (prioridade in ('alta', 'media', 'baixa')),
  tecnologias text[] not null default '{}',
  dificuldade smallint check (dificuldade between 1 and 5),
  tema_dificuldade text,
  impedimento text check (impedimento in ('nenhum', 'rede_infraestrutura', 'acesso_permissao',
    'ambiente_fora_do_ar', 'dependencia_outro_time', 'cliente_fornecedor', 'outro')),
  impedimento_outro text,
  bloco_encontrado boolean not null,
  bloco_valido boolean not null,
  avisos text[] not null default '{}',
  lido_em timestamptz not null default now()
);

create table public.sincronizacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  time_id uuid not null references public.times (id) on delete cascade,
  iniciada_por uuid references public.pessoas (id) on delete set null,
  inicio timestamptz not null default now(),
  fim timestamptz,
  cards_lidos integer not null default 0,
  blocos_validos integer not null default 0,
  erros jsonb not null default '[]'::jsonb,
  status text not null default 'rodando' check (status in ('rodando', 'concluida', 'erro'))
);

-- Evidências (RF06): toda evidência tem origem e link. Força pela regra 10.3.
create table public.evidencias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  competencia_id uuid references public.competencias (id) on delete cascade,
  tecnologia text,
  tipo text not null check (tipo in ('card', 'etapa', 'mini_projeto', 'certificacao', 'curriculo',
    'autoavaliacao', 'ajuda', 'avaliacao_comportamental')),
  forca smallint not null check (forca between 1 and 4),
  nivel text check (nivel in ('M1', 'M2', 'M3', 'M4')),
  origem_tipo text not null check (origem_tipo in ('card', 'autoavaliacao', 'avaliacao_comportamental', 'etapa')),
  origem_id uuid not null,
  url_origem text,
  descricao text not null,
  criado_em timestamptz not null default now(),
  check (competencia_id is not null or tecnologia is not null)
);

-- Barreiras (RF14): individual (pessoa e tecnologia) ou do time (tecnologia).
create table public.barreiras (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  escopo text not null check (escopo in ('individual', 'time')),
  time_id uuid not null references public.times (id) on delete cascade,
  pessoa_id uuid references public.pessoas (id) on delete cascade,
  tecnologia text not null,
  pessoas_afetadas smallint,
  status text not null default 'aberta' check (status in ('aberta', 'superada')),
  detectada_em timestamptz not null default now(),
  superada_em timestamptz,
  check ((escopo = 'individual') = (pessoa_id is not null)),
  unique nulls not distinct (escopo, time_id, pessoa_id, tecnologia)
);

-- Maturidade e prontidão (RF12): histórico; o cálculo mais recente vale.
create table public.maturidade_calculos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  modelo_cargo_id uuid not null references public.modelos_cargo (id) on delete cascade,
  nivel text not null check (nivel in ('em_formacao', 'M1', 'M2', 'M3', 'M4')),
  nivel_tecnico text not null check (nivel_tecnico in ('em_formacao', 'M1', 'M2', 'M3', 'M4')),
  nivel_comportamental text not null check (nivel_comportamental in ('em_formacao', 'M1', 'M2', 'M3', 'M4')),
  prontidao_pct smallint not null check (prontidao_pct between 0 and 100),
  por_competencia jsonb not null,
  calculado_em timestamptz not null default now()
);

create index on public.perguntas_autoavaliacao (modelo_cargo_id, ordem);
create index on public.perguntas_autoavaliacao (empresa_id);
create index on public.perguntas_autoavaliacao (competencia_id);
create index on public.autoavaliacoes (empresa_id);
create index on public.autoavaliacoes (modelo_cargo_id);
create index on public.interesses (pessoa_id);
create index on public.interesses (empresa_id);
create index on public.interesses (competencia_id);
create index on public.avaliacoes_comportamentais (empresa_id);
create index on public.avaliacoes_comportamentais (lider_id);
create index on public.cards (empresa_id);
create index on public.cards (responsavel_id);
create index on public.registros_bloco (pessoa_id, lido_em);
create index on public.registros_bloco (time_id);
create index on public.registros_bloco (empresa_id);
create index on public.sincronizacoes (time_id, inicio desc);
create index on public.sincronizacoes (empresa_id);
create index on public.sincronizacoes (iniciada_por);
create index on public.evidencias (pessoa_id, competencia_id);
create index on public.evidencias (empresa_id);
create index on public.evidencias (competencia_id);
create index on public.barreiras (time_id, status);
create index on public.barreiras (pessoa_id);
create index on public.barreiras (empresa_id);
create index on public.maturidade_calculos (pessoa_id, calculado_em desc);
create index on public.maturidade_calculos (empresa_id);
create index on public.maturidade_calculos (modelo_cargo_id);

-- Função única de visibilidade (RF02, PRD seção 3) para dados de uma pessoa.
-- Células "?" da matriz ficam negadas até a decisão da equipe.
create function public.pode_ver(p_pessoa uuid, p_dado text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case
    when p_pessoa is null then false
    -- Registros do bloco, barreiras individuais, evidências, autoavaliação e
    -- interesses: a própria pessoa e o líder do time dela. RH: pendente (negado).
    when p_dado in ('registros', 'barreiras', 'evidencias', 'autoavaliacao', 'interesses') then
      p_pessoa = public.pessoa_atual() or public.sou_lider_de(p_pessoa)
    -- Maturidade, prontidão e avaliação comportamental: líder do time e RH da
    -- mesma empresa. O liderado recebe o número só se pedir (RF13, depois).
    when p_dado in ('maturidade', 'avaliacao_comportamental') then
      public.sou_lider_de(p_pessoa)
      or (
        public.tenho_perfil('rh')
        and exists (select 1 from public.pessoas p where p.id = p_pessoa and p.empresa_id = public.empresa_atual())
      )
    else false
  end
$$;

revoke execute on function public.pode_ver(uuid, text) from public, anon;
grant execute on function public.pode_ver(uuid, text) to authenticated;

alter table public.tecnologias enable row level security;
alter table public.perguntas_autoavaliacao enable row level security;
alter table public.autoavaliacoes enable row level security;
alter table public.interesses enable row level security;
alter table public.avaliacoes_comportamentais enable row level security;
alter table public.cards enable row level security;
alter table public.registros_bloco enable row level security;
alter table public.sincronizacoes enable row level security;
alter table public.evidencias enable row level security;
alter table public.barreiras enable row level security;
alter table public.maturidade_calculos enable row level security;

revoke all on public.tecnologias, public.perguntas_autoavaliacao, public.autoavaliacoes, public.interesses,
  public.avaliacoes_comportamentais, public.cards, public.registros_bloco, public.sincronizacoes,
  public.evidencias, public.barreiras, public.maturidade_calculos from anon;

create policy tecnologias_leitura on public.tecnologias for select to authenticated using (true);

create policy perguntas_leitura on public.perguntas_autoavaliacao for select to authenticated
  using (empresa_id = (select public.empresa_atual()));

create policy autoavaliacoes_leitura on public.autoavaliacoes for select to authenticated
  using (public.pode_ver(pessoa_id, 'autoavaliacao'));

create policy interesses_leitura on public.interesses for select to authenticated
  using (public.pode_ver(pessoa_id, 'interesses'));

create policy comportamentais_leitura on public.avaliacoes_comportamentais for select to authenticated
  using (public.pode_ver(pessoa_id, 'avaliacao_comportamental'));

create policy cards_leitura on public.cards for select to authenticated
  using (public.lidero_time(time_id) or responsavel_id = (select public.pessoa_atual()));

create policy registros_leitura on public.registros_bloco for select to authenticated
  using (public.lidero_time(time_id) or public.pode_ver(pessoa_id, 'registros'));

create policy sincronizacoes_leitura on public.sincronizacoes for select to authenticated
  using (public.lidero_time(time_id));

create policy evidencias_leitura on public.evidencias for select to authenticated
  using (public.pode_ver(pessoa_id, 'evidencias'));

-- Barreira do time: o líder e os membros do time (sem nomes: a linha não tem pessoa).
create policy barreiras_leitura on public.barreiras for select to authenticated
  using (
    case when escopo = 'individual' then public.pode_ver(pessoa_id, 'barreiras')
    else public.lidero_time(time_id) or public.sou_membro_do_time(time_id) end
  );

create policy maturidade_leitura on public.maturidade_calculos for select to authenticated
  using (public.pode_ver(pessoa_id, 'maturidade'));

grant select on public.tecnologias, public.perguntas_autoavaliacao, public.autoavaliacoes, public.interesses,
  public.avaliacoes_comportamentais, public.cards, public.registros_bloco, public.sincronizacoes,
  public.evidencias, public.barreiras, public.maturidade_calculos to authenticated;
