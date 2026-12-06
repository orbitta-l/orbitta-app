-- Padrão da hierarquia, pelo exemplo da equipe:
--   Desenvolvimento Web (categoria) > Backend (especialização) > Autenticação (competência)
-- Categoria é a área ampla; especialização é a frente de trabalho dentro dela;
-- competência é uma habilidade concreta, com nome curto (até 4 palavras).
-- Só renomeia (nada é apagado): o catálogo base e, nas empresas, as
-- especializações e competências que vieram do catálogo antigo.

create temporary table de_para_especializacao (categoria text, antigo text, novo text) on commit drop;
insert into de_para_especializacao values
  ('Desenvolvimento Web', 'Frontend Web', 'Frontend'),
  ('Desenvolvimento Web', 'Backend Web', 'Backend'),
  ('Desenvolvimento Mobile', 'Desenvolvimento Nativo', 'Nativo'),
  ('Desenvolvimento Mobile', 'Cross-Platform', 'Multiplataforma'),
  ('Cloud e DevOps', 'CI/CD e Automação', 'CI/CD'),
  ('Cloud e DevOps', 'Infraestrutura e Containers', 'Infraestrutura'),
  ('Ciência de Dados e IA', 'Análise e Visualização', 'Análise de Dados'),
  ('Segurança da Informação', 'AppSec', 'Segurança de Aplicações'),
  ('Segurança da Informação', 'Infraestrutura Segura', 'Segurança de Infraestrutura'),
  ('UX/UI Design', 'UI Design', 'UI'),
  ('UX/UI Design', 'UX Research', 'UX'),
  ('Engenharia de Software', 'Qualidade e Testes', 'Qualidade'),
  ('Comportamentais', 'Raciocínio e Negócio', 'Raciocínio');

create temporary table de_para_competencia (antigo text, novo text, descricao text) on commit drop;
insert into de_para_competencia values
  ('Design Responsivo (HTML/CSS)', 'HTML e CSS', 'Interfaces responsivas, com boas práticas de layout e semântica.'),
  ('Interatividade (JavaScript/DOM)', 'JavaScript e DOM', 'Interfaces interativas e manipulação do DOM.'),
  ('Desenvolvimento Acessível', 'Acessibilidade', 'Interfaces que todas as pessoas conseguem usar (WAI-ARIA, contraste, teclado).'),
  ('Otimização de Performance Web', 'Performance Web', 'Carregamento, renderização e métricas web vitais.'),
  ('Criação e Gestão de APIs (REST)', 'APIs REST', 'Modelagem de endpoints, versionamento e boas práticas REST.'),
  ('Implementação de Regras de Negócio', 'Regras de Negócio', 'Lógica de domínio e validações no servidor.'),
  ('Modelagem e Consultas SQL/NoSQL', 'Banco de Dados', 'Modelagem e consultas eficientes em SQL e NoSQL.'),
  ('Autenticação e Controle de Acesso', 'Autenticação', 'Sessões, tokens, OAuth2/OpenID e autorização por papéis.'),
  ('iOS Swift/Kotlin', 'Swift e Kotlin', 'Desenvolvimento nativo para iOS e Android.'),
  ('Flutter/React Native', 'Flutter e React Native', 'Um código para iOS e Android.'),
  ('Pipelines CI/CD (GitLab/Jenkins)', 'Pipelines de CI/CD', 'Automação de build, teste e deploy.'),
  ('Monitoramento e Logging (Prometheus/ELK)', 'Monitoramento e Logs', 'Observabilidade dos sistemas em produção.'),
  ('Infraestrutura como Código (Terraform)', 'Infraestrutura como Código', 'Provisionamento de infraestrutura por código (Terraform e similares).'),
  ('Estatística Aplicada', 'Estatística', 'Métodos estatísticos para analisar dados.'),
  ('Visualização de Dados (D3/Tableau)', 'Visualização de Dados', 'Painéis e relatórios visuais.'),
  ('Gestão de Identidade e Acesso (IAM)', 'Gestão de Acessos', 'Identidade e controle de acesso em ambientes de nuvem (IAM).'),
  ('Design System e Componentização', 'Design System', 'Bibliotecas de componentes reutilizáveis.'),
  ('Prototipagem (Figma/Sketch)', 'Prototipagem', 'Protótipos de alta fidelidade.'),
  ('Criação de Personas e Jornadas', 'Personas e Jornadas', 'Mapeamento da experiência de quem usa.'),
  ('Entrevistas e Testes de Usabilidade', 'Testes de Usabilidade', 'Entrevistas e testes com quem usa.'),
  ('Arquitetura e Design de Software', 'Design de Software', 'Desenho de soluções, padrões e decisões técnicas.'),
  ('Iniciativa e Proatividade', 'Proatividade', 'Agir antes, identificando oportunidades e riscos.');

-- Catálogo base.
update public.catalogo_base b
set especializacao = d.novo
from de_para_especializacao d
where b.categoria = d.categoria and b.especializacao = d.antigo;

-- "Práticas de Desenvolvimento" era ampla demais: vira Arquitetura e Fluxo de Trabalho.
update public.catalogo_base
set especializacao = case when competencia = 'Versionamento com Git' then 'Fluxo de Trabalho' else 'Arquitetura' end
where categoria = 'Engenharia de Software' and especializacao = 'Práticas de Desenvolvimento';

update public.catalogo_base b
set competencia = d.novo, descricao = d.descricao
from de_para_competencia d
where b.competencia = d.antigo;

-- Empresas: renomeia o que veio do catálogo antigo, sem colidir com nomes que já existem.
update public.especializacoes e
set nome = d.novo
from public.categorias c, de_para_especializacao d
where e.categoria_id = c.id
  and lower(c.nome) = lower(d.categoria)
  and lower(e.nome) = lower(d.antigo)
  and not exists (
    select 1 from public.especializacoes outra
    where outra.categoria_id = e.categoria_id and lower(outra.nome) = lower(d.novo)
  );

update public.competencias co
set nome = d.novo
from de_para_competencia d
where lower(co.nome) = lower(d.antigo)
  and not exists (
    select 1 from public.competencias outra
    where outra.empresa_id = co.empresa_id and lower(outra.nome) = lower(d.novo)
  );
