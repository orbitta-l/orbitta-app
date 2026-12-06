-- Hierarquia das competências: categoria (técnica ou comportamental) >
-- especialização > competência. Os modelos de cargo passam a organizar as
-- competências nessa hierarquia.
--
-- catalogo_base: catálogo global de partida, reaproveitado do banco antigo
-- (tabelas categoria, especializacao e competencia), mais as comportamentais
-- agrupadas e algumas práticas de engenharia de software. A IA e o RH usam
-- como sugestão; cada empresa tem a própria hierarquia.

create table public.catalogo_base (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('tecnica', 'comportamental')),
  categoria text not null,
  categoria_descricao text,
  especializacao text not null,
  competencia text not null,
  descricao text,
  unique (categoria, especializacao, competencia)
);

insert into public.catalogo_base (tipo, categoria, categoria_descricao, especializacao, competencia, descricao) values
-- Técnicas (banco antigo)
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Frontend Web', 'Design Responsivo (HTML/CSS)', 'Construção de interfaces responsivas com boas práticas de layout e semântica.'),
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Frontend Web', 'Interatividade (JavaScript/DOM)', 'Criação de interfaces interativas e manipulação do DOM.'),
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Frontend Web', 'Desenvolvimento Acessível', 'Acessibilidade (WAI-ARIA) e inclusão em interfaces web.'),
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Frontend Web', 'Otimização de Performance Web', 'Melhorias de carregamento, renderização e métricas web vitais.'),
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Backend Web', 'Criação e Gestão de APIs (REST)', 'Modelagem de endpoints, versionamento e boas práticas REST.'),
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Backend Web', 'Implementação de Regras de Negócio', 'Lógica de domínio e validações no servidor.'),
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Backend Web', 'Modelagem e Consultas SQL/NoSQL', 'Esquemas de dados e consultas eficientes.'),
('tecnica', 'Desenvolvimento Web', 'Desenvolvimento de aplicações web', 'Backend Web', 'Autenticação e Controle de Acesso', 'Sessões, tokens, OAuth2/OpenID e autorização por papéis.'),
('tecnica', 'Desenvolvimento Mobile', 'Aplicativos móveis', 'Desenvolvimento Nativo', 'iOS Swift/Kotlin', 'Desenvolvimento nativo para iOS e Android.'),
('tecnica', 'Desenvolvimento Mobile', 'Aplicativos móveis', 'Cross-Platform', 'Flutter/React Native', 'Desenvolvimento cross-platform.'),
('tecnica', 'Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'CI/CD e Automação', 'Pipelines CI/CD (GitLab/Jenkins)', 'Automação de build, teste e deploy.'),
('tecnica', 'Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'CI/CD e Automação', 'Monitoramento e Logging (Prometheus/ELK)', 'Observabilidade de sistemas.'),
('tecnica', 'Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'Infraestrutura e Containers', 'Docker e Kubernetes', 'Containers e orquestração.'),
('tecnica', 'Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'Infraestrutura e Containers', 'Infraestrutura como Código (Terraform)', 'Provisionamento de infraestrutura via código.'),
('tecnica', 'Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Análise e Visualização', 'Estatística Aplicada', 'Métodos estatísticos para análise de dados.'),
('tecnica', 'Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Análise e Visualização', 'Visualização de Dados (D3/Tableau)', 'Dashboards e relatórios visuais.'),
('tecnica', 'Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Machine Learning', 'Redes Neurais', 'Modelos de machine learning.'),
('tecnica', 'Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Machine Learning', 'Processamento de Linguagem Natural (NLP)', 'Tratamento de dados textuais.'),
('tecnica', 'Segurança da Informação', 'Proteção de sistemas e dados', 'AppSec', 'Análise de Vulnerabilidades', 'Identificação de falhas de segurança em aplicações.'),
('tecnica', 'Segurança da Informação', 'Proteção de sistemas e dados', 'AppSec', 'OWASP Top 10', 'Mitigação das principais falhas web.'),
('tecnica', 'Segurança da Informação', 'Proteção de sistemas e dados', 'Infraestrutura Segura', 'Gestão de Identidade e Acesso (IAM)', 'Controle de acesso em ambientes cloud.'),
('tecnica', 'Segurança da Informação', 'Proteção de sistemas e dados', 'Infraestrutura Segura', 'Hardening de Servidores', 'Configuração segura de sistemas operacionais e redes.'),
('tecnica', 'UX/UI Design', 'Experiência e design de interface', 'UI Design', 'Design System e Componentização', 'Bibliotecas de componentes.'),
('tecnica', 'UX/UI Design', 'Experiência e design de interface', 'UI Design', 'Prototipagem (Figma/Sketch)', 'Protótipos de alta fidelidade.'),
('tecnica', 'UX/UI Design', 'Experiência e design de interface', 'UX Research', 'Criação de Personas e Jornadas', 'Mapeamento da experiência do usuário.'),
('tecnica', 'UX/UI Design', 'Experiência e design de interface', 'UX Research', 'Entrevistas e Testes de Usabilidade', 'Pesquisa qualitativa e quantitativa.'),
-- Técnicas (práticas de engenharia que faltavam no banco antigo)
('tecnica', 'Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Qualidade e Testes', 'Testes Automatizados', 'Testes unitários, de integração e de ponta a ponta.'),
('tecnica', 'Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Qualidade e Testes', 'Revisão de Código', 'Revisar e receber revisão de código com critério e respeito.'),
('tecnica', 'Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Práticas de Desenvolvimento', 'Versionamento com Git', 'Branches, commits e integração de código em equipe.'),
('tecnica', 'Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Práticas de Desenvolvimento', 'Arquitetura e Design de Software', 'Desenho de soluções, padrões e decisões técnicas.'),
-- Comportamentais (banco antigo, agora agrupadas)
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Relacionamento', 'Comunicação', 'Expressar ideias de forma clara e ouvir atentamente.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Relacionamento', 'Trabalho em Equipe', 'Colaborar com outras pessoas para alcançar objetivos comuns.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Relacionamento', 'Mentoria', 'Ensinar e desenvolver outras pessoas do time.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Autogestão', 'Adaptabilidade', 'Ajustar-se a novas condições e desafios com flexibilidade.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Autogestão', 'Iniciativa e Proatividade', 'Agir antecipadamente, identificando oportunidades e riscos.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Autogestão', 'Vontade de Aprender', 'Curiosidade e iniciativa para adquirir novos conhecimentos.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Raciocínio e Negócio', 'Pensamento Crítico', 'Analisar informações de forma objetiva para decidir.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Raciocínio e Negócio', 'Resolução de Problemas', 'Identificar, analisar e resolver problemas com autonomia.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Raciocínio e Negócio', 'Visão de Negócio', 'Alinhar as entregas técnicas aos objetivos do negócio.'),
('comportamental', 'Comportamentais', 'Como a pessoa trabalha e se relaciona', 'Liderança', 'Liderança Técnica', 'Orientar e influenciar tecnicamente outras pessoas do time.');

-- Hierarquia de cada empresa.
create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('tecnica', 'comportamental')),
  descricao text,
  criado_em timestamptz not null default now(),
  unique (empresa_id, nome)
);

create table public.especializacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  categoria_id uuid not null references public.categorias (id) on delete cascade,
  nome text not null,
  descricao text,
  criado_em timestamptz not null default now(),
  unique (categoria_id, nome)
);

alter table public.competencias
  add column especializacao_id uuid references public.especializacoes (id) on delete set null;

create index on public.categorias (empresa_id);
create index on public.especializacoes (empresa_id);
create index on public.especializacoes (categoria_id);
create index on public.competencias (especializacao_id);

-- Garante categoria e especialização da empresa logada e devolve o id da
-- especialização. Reaproveita o que já existe (mesmo nome, sem diferenciar
-- maiúsculas). Roda com as permissões de quem chama: só o RH consegue gravar.
create function public.garantir_especializacao(p_tipo text, p_categoria text, p_especializacao text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_empresa uuid := public.empresa_atual();
  v_categoria uuid;
  v_especializacao uuid;
  v_base public.catalogo_base;
begin
  if v_empresa is null or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  if coalesce(btrim(p_categoria), '') = '' or coalesce(btrim(p_especializacao), '') = '' then
    raise exception 'Informe a categoria e a especialização.';
  end if;

  select id into v_categoria from public.categorias
  where empresa_id = v_empresa and lower(nome) = lower(btrim(p_categoria));

  if v_categoria is null then
    select * into v_base from public.catalogo_base where lower(categoria) = lower(btrim(p_categoria)) limit 1;
    insert into public.categorias (empresa_id, nome, tipo, descricao)
    values (v_empresa, coalesce(v_base.categoria, btrim(p_categoria)), coalesce(v_base.tipo, p_tipo), v_base.categoria_descricao)
    returning id into v_categoria;
  end if;

  select id into v_especializacao from public.especializacoes
  where categoria_id = v_categoria and lower(nome) = lower(btrim(p_especializacao));

  if v_especializacao is null then
    insert into public.especializacoes (empresa_id, categoria_id, nome)
    values (v_empresa, v_categoria, btrim(p_especializacao))
    returning id into v_especializacao;
  end if;

  return v_especializacao;
end;
$$;

revoke execute on function public.garantir_especializacao(text, text, text) from public, anon;
grant execute on function public.garantir_especializacao(text, text, text) to authenticated;

-- Regras de acesso: quem é da empresa lê; o RH edita. Catálogo base: leitura.
alter table public.catalogo_base enable row level security;
alter table public.categorias enable row level security;
alter table public.especializacoes enable row level security;
revoke all on public.catalogo_base, public.categorias, public.especializacoes from anon;

create policy catalogo_base_leitura on public.catalogo_base for select to authenticated using (true);

create policy categorias_leitura on public.categorias for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy categorias_rh on public.categorias for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

create policy especializacoes_leitura on public.especializacoes for select to authenticated
  using (empresa_id = (select public.empresa_atual()));
create policy especializacoes_rh on public.especializacoes for all to authenticated
  using (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')))
  with check (empresa_id = (select public.empresa_atual()) and (select public.tenho_perfil('rh')));

grant select on public.catalogo_base to authenticated;
grant select, insert, update, delete on public.categorias, public.especializacoes to authenticated;

-- Classifica as competências que já existem e têm o mesmo nome de uma do
-- catálogo base. As demais ficam sem classificação; o RH classifica no editor.
do $$
declare
  v_linha record;
  v_categoria uuid;
  v_especializacao uuid;
begin
  for v_linha in
    select c.id, c.empresa_id, b.tipo, b.categoria, b.categoria_descricao, b.especializacao
    from public.competencias c
    join public.catalogo_base b on lower(b.competencia) = lower(c.nome)
    where c.especializacao_id is null
  loop
    insert into public.categorias (empresa_id, nome, tipo, descricao)
    values (v_linha.empresa_id, v_linha.categoria, v_linha.tipo, v_linha.categoria_descricao)
    on conflict (empresa_id, nome) do nothing;
    select id into v_categoria from public.categorias where empresa_id = v_linha.empresa_id and nome = v_linha.categoria;

    insert into public.especializacoes (empresa_id, categoria_id, nome)
    values (v_linha.empresa_id, v_categoria, v_linha.especializacao)
    on conflict (categoria_id, nome) do nothing;
    select id into v_especializacao from public.especializacoes where categoria_id = v_categoria and nome = v_linha.especializacao;

    update public.competencias set especializacao_id = v_especializacao where id = v_linha.id;
  end loop;
end;
$$;
