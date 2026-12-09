-- Rode este arquivo inteiro no SQL Editor do Supabase (projeto ORBITTA).
-- É a migração supabase/migrations/20261209150000_catalogo_tecnico_completo.sql,
-- dentro de uma transação: se algum comando falhar, nada é gravado.
-- Pode rodar de novo sem duplicar nada.

begin;

-- Catálogo técnico completo: 7 categorias, 15 especializações e 54 competências,
-- cada uma com a régua de 4 níveis (M1 a M4) em ações observáveis.
--
-- Base: a lista da equipe (8/12/2026), ajustada ao padrão da hierarquia
-- (especialização curta; competência com até 4 palavras) e com o que faltava
-- para a parte técnica: frameworks de componentes, IA generativa, gestão de
-- ambientes e testes de segurança. Itens de comportamento (postura ética,
-- colaboração) saem da parte técnica: quem avalia comportamento é o líder.
--
-- A régua serve à autoavaliação técnica (a pessoa escolhe a frase que descreve
-- o que faz hoje) e de ponto de partida para as rubricas dos perfis técnicos.
--
-- O que este arquivo faz:
--   1. rubrica no catálogo base e nas competências da empresa;
--   2. troca as linhas técnicas do catálogo base pela lista nova;
--   3. cria em cada empresa as categorias, especializações e competências que
--      faltam (as que já existem, inclusive as usadas em modelos aprovados,
--      ficam como estão e só ganham a régua se não tiverem uma);
--   4. liga as tecnologias do bloco às competências novas.
-- Pode rodar mais de uma vez.

alter table public.catalogo_base add column if not exists rubrica jsonb;
alter table public.competencias add column if not exists rubrica jsonb;

create temporary table novo_catalogo (
  categoria text, categoria_descricao text, especializacao text, competencia text, descricao text,
  m1 text, m2 text, m3 text, m4 text
) on commit drop;

insert into novo_catalogo values
-- Desenvolvimento Web
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Frontend', 'HTML e CSS', 'Páginas com HTML semântico e layout responsivo.',
 'Monta páginas simples seguindo um exemplo ou tutorial.', 'Cria layouts responsivos com flexbox e grid sem ajuda.', 'Resolve problemas de layout entre navegadores e organiza o CSS de telas grandes.', 'Define a arquitetura de estilos do projeto e orienta o time.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Frontend', 'JavaScript e DOM', 'Interatividade no navegador e manipulação do DOM.',
 'Ajusta scripts existentes com orientação.', 'Implementa interações, eventos e chamadas assíncronas sozinho.', 'Depura problemas de estado, assincronia e memória no navegador.', 'Define padrões de código JavaScript e revisa o trabalho do time.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Frontend', 'Frameworks de Componentes', 'Interfaces em componentes com React, Vue ou Angular.',
 'Altera componentes existentes seguindo o padrão do projeto.', 'Cria componentes com estado, propriedades e chamadas a APIs.', 'Organiza o estado da aplicação e resolve problemas de renderização.', 'Define a arquitetura de componentes e as bibliotecas do projeto.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Frontend', 'Performance Web', 'Carregamento, renderização e métricas web vitais.',
 'Conhece as métricas de performance e roda ferramentas como o Lighthouse.', 'Otimiza imagens, carregamento e pacotes de uma tela.', 'Diagnostica gargalos com as ferramentas do navegador e corrige a causa.', 'Define metas de performance e acompanha o produto inteiro.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Frontend', 'Acessibilidade', 'Interfaces que todas as pessoas conseguem usar.',
 'Conhece o básico: texto alternativo, contraste e rótulos.', 'Entrega telas navegáveis por teclado e por leitor de tela.', 'Audita telas com a WCAG e corrige componentes complexos.', 'Define o padrão de acessibilidade do produto e treina o time.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Backend', 'APIs REST', 'Endpoints, contratos e versionamento de APIs.',
 'Cria endpoints simples seguindo um exemplo do projeto.', 'Projeta e implementa endpoints com validação e tratamento de erros.', 'Desenha contratos, versionamento e paginação de APIs com muitos consumidores.', 'Define o padrão de APIs da empresa e revisa os desenhos do time.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Backend', 'Banco de Dados', 'Modelagem e consultas em SQL e NoSQL.',
 'Escreve consultas simples de leitura e escrita.', 'Modela tabelas, relacionamentos e consultas com junções.', 'Otimiza consultas com índices e planos de execução e planeja migrações.', 'Escolhe a estratégia de dados de sistemas inteiros.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Backend', 'Regras de Negócio', 'Lógica de domínio e validações no servidor.',
 'Implementa regras simples já especificadas.', 'Traduz uma regra do negócio em código testado, sem ajuda.', 'Organiza regras complexas em camadas e trata os casos de borda.', 'Desenha o modelo de domínio e orienta decisões com o negócio.'),
('Desenvolvimento Web', 'Aplicações web, da interface ao servidor', 'Backend', 'Autenticação', 'Login, sessões, tokens e controle de acesso.',
 'Usa a autenticação pronta do projeto.', 'Implementa login, sessões ou tokens e permissões por papel.', 'Integra OAuth2 ou OpenID e protege rotas e dados sensíveis.', 'Define a estratégia de identidade e acesso dos sistemas.'),
-- Desenvolvimento Mobile
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Nativo', 'Swift e Kotlin', 'Programação nativa para iOS e Android.',
 'Ajusta telas de um app nativo com orientação.', 'Desenvolve telas e fluxos completos em Swift ou Kotlin.', 'Resolve problemas de ciclo de vida, memória e concorrência.', 'Define a arquitetura dos apps nativos e orienta o time.'),
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Nativo', 'Recursos Nativos', 'Câmera, GPS, notificações e outros recursos do aparelho.',
 'Usa um recurso nativo seguindo a documentação.', 'Integra câmera, localização ou notificações com as permissões corretas.', 'Trata bateria, privacidade e falhas no uso dos recursos do aparelho.', 'Decide como o produto usa os recursos nativos com segurança.'),
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Nativo', 'Publicação nas Lojas', 'Assinatura, revisão e publicação na App Store e no Google Play.',
 'Acompanha uma publicação feita por outra pessoa.', 'Gera versões assinadas e publica nas lojas.', 'Resolve rejeições das lojas e organiza lançamentos graduais.', 'Define o processo de lançamento dos apps da empresa.'),
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Nativo', 'Diretrizes de Plataforma', 'Padrões de interface do Material Design e das Human Interface Guidelines.',
 'Conhece as diretrizes de interface de cada plataforma.', 'Implementa telas que seguem as diretrizes da plataforma.', 'Adapta o design do produto às diferenças entre iOS e Android.', 'Define como o produto equilibra identidade própria e padrões das plataformas.'),
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Multiplataforma', 'Flutter e React Native', 'Uma base de código para iOS e Android.',
 'Ajusta telas de um app multiplataforma com orientação.', 'Desenvolve fluxos completos reaproveitando o código entre plataformas.', 'Escreve pontes para código nativo quando o framework não basta.', 'Decide entre multiplataforma e nativo e define a arquitetura.'),
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Multiplataforma', 'Gerenciamento de Estado', 'Estado da aplicação de forma previsível.',
 'Usa o padrão de estado já adotado no projeto.', 'Organiza o estado de telas e fluxos sem ajuda.', 'Resolve problemas de sincronização, cache e uso sem conexão.', 'Escolhe a solução de estado do projeto e treina o time.'),
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Multiplataforma', 'Integração com APIs', 'Consumo de serviços web no app.',
 'Consome uma API seguindo um exemplo.', 'Integra APIs com tratamento de erro e de carregamento.', 'Trata conexão instável, sincronização sem conexão e autenticação.', 'Define com o backend o contrato entre os apps e os serviços.'),
('Desenvolvimento Mobile', 'Aplicativos para iOS e Android', 'Multiplataforma', 'Testes Multiplataforma', 'Teste e depuração em vários aparelhos.',
 'Testa o app manualmente em um aparelho ou emulador.', 'Escreve testes automatizados e depura falhas em iOS e Android.', 'Monta a estratégia de testes em vários aparelhos e versões.', 'Define a qualidade mínima para publicar e orienta o time.'),
-- Ciência de Dados e IA
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Análise de Dados', 'Preparação de Dados', 'Coleta, limpeza e transformação de dados (ETL).',
 'Limpa e junta planilhas ou tabelas com orientação.', 'Monta rotinas de coleta e limpeza com SQL ou Python.', 'Cria pipelines de dados confiáveis, com checagem de qualidade.', 'Define a arquitetura de dados analíticos da empresa.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Análise de Dados', 'Análise Exploratória', 'Estatística e exploração para gerar descobertas.',
 'Calcula médias, contagens e gráficos simples.', 'Explora um conjunto de dados e encontra padrões relevantes.', 'Usa estatística para testar hipóteses e evitar conclusões erradas.', 'Orienta o time sobre métodos e revisa as análises.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Análise de Dados', 'Visualização de Dados', 'Gráficos e painéis que comunicam o resultado.',
 'Monta gráficos prontos numa ferramenta de BI ou planilha.', 'Escolhe o gráfico certo e monta painéis claros.', 'Conta uma história com dados para quem decide.', 'Define o padrão visual de dados da empresa.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Análise de Dados', 'Formulação de Problemas', 'Transformar uma pergunta de negócio em análise.',
 'Responde perguntas de dados já bem definidas.', 'Transforma um pedido do negócio em perguntas e métricas.', 'Identifica o problema real por trás do pedido e propõe a abordagem.', 'Orienta áreas da empresa a decidir com dados.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Machine Learning', 'Modelagem Preditiva', 'Modelos de regressão e classificação.',
 'Treina um modelo simples seguindo um tutorial.', 'Escolhe e treina modelos de regressão ou classificação para um problema.', 'Cria variáveis, ajusta hiperparâmetros e compara abordagens.', 'Define a estratégia de modelagem de problemas complexos.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Machine Learning', 'Avaliação de Modelos', 'Treino, validação e métricas de modelos.',
 'Divide os dados em treino e teste com orientação.', 'Avalia modelos com a métrica adequada e validação cruzada.', 'Detecta vazamento de dados, sobreajuste e viés.', 'Define os critérios para um modelo ir para produção.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Machine Learning', 'Bibliotecas de ML', 'scikit-learn, TensorFlow, PyTorch e similares.',
 'Usa funções prontas de uma biblioteca seguindo exemplos.', 'Monta fluxos completos de treino com as bibliotecas, sem ajuda.', 'Customiza modelos e otimiza o treino com as bibliotecas.', 'Escolhe as ferramentas de ML da empresa.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Machine Learning', 'Interpretação de Modelos', 'Explicar o que o modelo aprendeu e os limites dele.',
 'Lê as métricas de um modelo com orientação.', 'Explica os resultados e as variáveis mais importantes.', 'Usa técnicas de explicabilidade e comunica riscos e limites.', 'Define como a empresa explica e audita os modelos.'),
('Ciência de Dados e IA', 'Análise, modelagem e inteligência artificial', 'Machine Learning', 'IA Generativa', 'Modelos de linguagem: prompts, RAG e avaliação de respostas.',
 'Usa modelos de linguagem por interface ou API seguindo exemplos.', 'Integra um modelo de linguagem a um sistema com prompts estruturados.', 'Monta RAG, avalia respostas e controla custo e qualidade.', 'Define o uso seguro de IA generativa na empresa.'),
-- Cloud e DevOps
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'Infraestrutura', 'Containers e Docker', 'Imagens, contêineres, volumes e redes.',
 'Sobe contêineres com comandos e arquivos prontos.', 'Escreve Dockerfile e compose com volumes, redes e variáveis.', 'Otimiza imagens e resolve problemas de rede e de armazenamento.', 'Define o padrão de contêineres e de orquestração da empresa.'),
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'Infraestrutura', 'Serviços Cloud', 'Computação, armazenamento e bancos na nuvem.',
 'Usa serviços de nuvem já configurados.', 'Configura máquinas, armazenamento e bancos gerenciados.', 'Desenha arquiteturas na nuvem pensando em custo e disponibilidade.', 'Define a estratégia de nuvem da empresa.'),
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'Infraestrutura', 'Monitoramento e Logs', 'Métricas, logs e alertas em produção.',
 'Consulta logs e painéis existentes.', 'Cria métricas, logs e alertas para um serviço.', 'Investiga incidentes cruzando métricas, logs e rastreamento.', 'Define a estratégia de observabilidade dos sistemas.'),
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'Infraestrutura', 'Diagnóstico de Servidores', 'Solução de problemas em servidores Linux.',
 'Acessa servidores e roda comandos básicos com orientação.', 'Diagnostica falhas comuns de disco, memória, processo e rede.', 'Resolve incidentes complexos em produção com método.', 'Define práticas de operação e orienta o time.'),
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'CI/CD', 'Integração Contínua', 'Build e testes automáticos a cada mudança.',
 'Entende o pipeline existente e lê os resultados.', 'Configura pipelines de build, testes e análise de código.', 'Deixa pipelines de vários projetos rápidos e confiáveis.', 'Define o padrão de integração contínua da empresa.'),
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'CI/CD', 'Entrega Contínua', 'Deploy automatizado e seguro.',
 'Faz deploy seguindo o processo existente.', 'Automatiza deploys para os ambientes do projeto.', 'Implementa deploys graduais e reversão automática.', 'Define a estratégia de entrega da empresa.'),
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'CI/CD', 'Infraestrutura como Código', 'Provisionamento por código (Terraform e similares).',
 'Altera arquivos de infraestrutura existentes com orientação.', 'Escreve módulos de infraestrutura para um projeto.', 'Organiza estado, módulos e ambientes de vários projetos.', 'Define o padrão de infraestrutura como código.'),
('Cloud e DevOps', 'Infraestrutura e operações automatizadas', 'CI/CD', 'Gestão de Ambientes', 'Ambientes, variáveis e segredos de cada etapa.',
 'Configura variáveis de ambiente seguindo instruções.', 'Mantém os ambientes de desenvolvimento, teste e produção consistentes.', 'Gerencia segredos e configurações com segurança entre ambientes.', 'Define como a empresa cria e controla ambientes.'),
-- Segurança da Informação
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Aplicações', 'Análise de Vulnerabilidades', 'Falhas de segurança em aplicações (OWASP).',
 'Conhece as falhas do OWASP Top 10.', 'Encontra vulnerabilidades comuns no próprio código e no de colegas.', 'Conduz análises de segurança e prioriza correções por risco.', 'Define o programa de segurança de aplicações.'),
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Aplicações', 'Defesas contra Ataques', 'Proteção contra injeção, XSS, CSRF e similares.',
 'Usa as proteções que o framework já oferece.', 'Implementa validação, escape e proteções contra ataques comuns.', 'Desenha defesas em camadas para sistemas críticos.', 'Define os padrões de código seguro da empresa.'),
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Aplicações', 'Criptografia e Hashing', 'Proteção de dados e de senhas.',
 'Sabe a diferença entre criptografia e hashing.', 'Armazena senhas com hashing seguro e usa TLS corretamente.', 'Escolhe algoritmos e gerencia chaves com segurança.', 'Define a política de criptografia da empresa.'),
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Aplicações', 'Testes de Segurança', 'Análise estática, dinâmica e de dependências.',
 'Roda as ferramentas de análise de segurança existentes.', 'Interpreta alertas de SAST, DAST e dependências e corrige.', 'Integra testes de segurança ao pipeline do time.', 'Define a estratégia de testes de segurança.'),
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Infraestrutura', 'Gestão de Acessos', 'Identidade e acesso (IAM) em nuvem e sistemas.',
 'Solicita e usa acessos seguindo o processo.', 'Configura papéis e permissões com o menor privilégio.', 'Audita acessos e automatiza a concessão e a revogação.', 'Define a política de identidade e acesso.'),
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Infraestrutura', 'Hardening de Sistemas', 'Configuração segura de sistemas operacionais.',
 'Aplica atualizações seguindo um roteiro.', 'Aplica guias de configuração segura em servidores.', 'Automatiza o hardening e verifica a conformidade.', 'Define a linha de base de segurança dos sistemas.'),
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Infraestrutura', 'Segurança de Redes', 'Firewalls, segmentação e tráfego seguro.',
 'Conhece portas, protocolos e o básico de firewall.', 'Configura regras de firewall e grupos de segurança.', 'Desenha a segmentação da rede e o acesso privado.', 'Define a arquitetura de rede segura da empresa.'),
('Segurança da Informação', 'Proteção de sistemas e dados', 'Segurança de Infraestrutura', 'Resposta a Incidentes', 'Detectar, conter e aprender com incidentes.',
 'Reconhece e reporta um incidente de segurança.', 'Participa da contenção seguindo o plano de resposta.', 'Conduz a investigação e a recuperação de um incidente.', 'Define o plano de resposta a incidentes.'),
-- UX/UI Design
('UX/UI Design', 'Experiência e design de interface', 'UX', 'Pesquisa com Usuários', 'Entrevistas e pesquisas para entender quem usa.',
 'Participa de entrevistas conduzidas por outra pessoa.', 'Planeja e conduz entrevistas e sintetiza os achados.', 'Escolhe métodos de pesquisa e liga os achados a decisões de produto.', 'Define a prática de pesquisa da empresa.'),
('UX/UI Design', 'Experiência e design de interface', 'UX', 'Personas e Jornadas', 'Mapeamento da experiência de quem usa.',
 'Usa personas e jornadas já criadas.', 'Cria personas e jornadas a partir de pesquisa.', 'Usa as jornadas para encontrar oportunidades no produto.', 'Mantém a visão de experiência de produtos inteiros.'),
('UX/UI Design', 'Experiência e design de interface', 'UX', 'Arquitetura da Informação', 'Organização de conteúdo e navegação.',
 'Organiza o conteúdo de uma tela com orientação.', 'Desenha a navegação e a hierarquia de um fluxo.', 'Estrutura produtos grandes com testes de navegação.', 'Define a arquitetura da informação do produto.'),
('UX/UI Design', 'Experiência e design de interface', 'UX', 'Testes de Usabilidade', 'Testes com usuários e avaliação heurística.',
 'Acompanha testes de usabilidade.', 'Conduz testes e avaliações heurísticas e propõe melhorias.', 'Planeja ciclos de testes e mede a melhora da experiência.', 'Define a prática de validação de usabilidade.'),
('UX/UI Design', 'Experiência e design de interface', 'UI', 'Design Visual', 'Tipografia, cor, grid e consistência.',
 'Aplica estilos existentes em telas novas.', 'Cria telas consistentes com tipografia, cor e grid.', 'Resolve problemas visuais complexos mantendo a identidade.', 'Define a linguagem visual do produto.'),
('UX/UI Design', 'Experiência e design de interface', 'UI', 'Prototipagem', 'Protótipos interativos para testar ideias.',
 'Monta protótipos simples numa ferramenta como o Figma.', 'Cria protótipos interativos de fluxos completos.', 'Usa protótipos de alta fidelidade para validar ideias com usuários.', 'Define como o time prototipa e valida.'),
('UX/UI Design', 'Experiência e design de interface', 'UI', 'Design System', 'Componentes e padrões reutilizáveis.',
 'Usa os componentes do design system existente.', 'Cria componentes novos seguindo o design system.', 'Evolui o design system junto com o time de desenvolvimento.', 'Lidera a estratégia e a governança do design system.'),
('UX/UI Design', 'Experiência e design de interface', 'UI', 'Decisões de Design', 'Justificar escolhas com dados e princípios.',
 'Explica as escolhas de design de uma tela.', 'Justifica decisões com heurísticas, pesquisa e dados.', 'Negocia decisões de design com produto e desenvolvimento.', 'Define os princípios de design do produto.'),
-- Engenharia de Software (base comum)
('Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Qualidade', 'Testes Automatizados', 'Testes unitários, de integração e de ponta a ponta.',
 'Roda e ajusta testes existentes.', 'Escreve testes unitários e de integração para o próprio código.', 'Usa mocks com critério e testa casos assíncronos e de borda.', 'Define a estratégia de testes do projeto.'),
('Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Qualidade', 'Revisão de Código', 'Revisar e receber revisão com critério.',
 'Recebe revisões e aplica as sugestões.', 'Revisa o código de colegas apontando problemas claros.', 'Revisa mudanças grandes considerando design, risco e manutenção.', 'Define o padrão de revisão do time.'),
('Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Arquitetura', 'Design de Software', 'Desenho de soluções, padrões e decisões técnicas.',
 'Segue a estrutura já definida no projeto.', 'Desenha a solução de uma funcionalidade com padrões conhecidos.', 'Toma decisões de arquitetura e registra os prós e contras.', 'Define a arquitetura de sistemas inteiros.'),
('Engenharia de Software', 'Práticas comuns a toda a engenharia', 'Fluxo de Trabalho', 'Versionamento com Git', 'Branches, commits e integração em equipe.',
 'Faz commits e envia mudanças com comandos básicos.', 'Trabalha com branches e pull requests e resolve conflitos.', 'Organiza o histórico, reverte mudanças e resolve situações difíceis.', 'Define o fluxo de versionamento do time.');

-- 1. Catálogo base: as linhas técnicas viram a lista nova (as comportamentais ficam).
delete from public.catalogo_base where tipo = 'tecnica';
insert into public.catalogo_base (tipo, categoria, categoria_descricao, especializacao, competencia, descricao, rubrica)
select 'tecnica', categoria, categoria_descricao, especializacao, competencia, descricao,
       jsonb_build_object('M1', m1, 'M2', m2, 'M3', m3, 'M4', m4)
from novo_catalogo;

-- 2. Hierarquia de cada empresa: cria o que falta, sem mexer no que existe.
insert into public.categorias (empresa_id, nome, tipo, descricao)
select distinct e.id, n.categoria, 'tecnica', n.categoria_descricao
from public.empresas e cross join novo_catalogo n
where not exists (select 1 from public.categorias c where c.empresa_id = e.id and lower(c.nome) = lower(n.categoria));

insert into public.especializacoes (empresa_id, categoria_id, nome)
select distinct c.empresa_id, c.id, n.especializacao
from novo_catalogo n
join public.categorias c on lower(c.nome) = lower(n.categoria)
where not exists (select 1 from public.especializacoes s where s.categoria_id = c.id and lower(s.nome) = lower(n.especializacao));

-- Competência que já existe na empresa (mesmo nome) fica onde está e só ganha a régua.
update public.competencias co
set rubrica = jsonb_build_object('M1', n.m1, 'M2', n.m2, 'M3', n.m3, 'M4', n.m4)
from novo_catalogo n
where lower(co.nome) = lower(n.competencia) and co.rubrica is null;

insert into public.competencias (empresa_id, nome, tipo, descricao, especializacao_id, rubrica)
select s.empresa_id, n.competencia, 'tecnica', n.descricao, s.id, jsonb_build_object('M1', n.m1, 'M2', n.m2, 'M3', n.m3, 'M4', n.m4)
from novo_catalogo n
join public.categorias c on lower(c.nome) = lower(n.categoria)
join public.especializacoes s on s.categoria_id = c.id and lower(s.nome) = lower(n.especializacao)
where not exists (select 1 from public.competencias co where co.empresa_id = s.empresa_id and lower(co.nome) = lower(n.competencia));

-- 3. Tecnologias do bloco ligadas às competências novas (comparação sem acento,
--    em minúsculas, por pedaço do nome da competência). Acrescenta, sem tirar as
--    palavras de hoje: os modelos já aprovados continuam ligados como estão.
update public.tecnologias t
set palavras_competencia = (select array_agg(distinct p) from unnest(t.palavras_competencia || v.palavras) as p)
from (values
  ('React', array['frameworks de componentes']),
  ('TypeScript', array['javascript e dom', 'frameworks de componentes', 'apis rest']),
  ('Node.js', array['apis rest', 'regras de negocio']),
  ('Java', array['apis rest', 'regras de negocio']),
  ('PostgreSQL', array['banco de dados']),
  ('Python', array['preparacao de dados', 'analise exploratoria', 'bibliotecas de ml']),
  ('Docker', array['containers e docker', 'gestao de ambientes']),
  ('Jest', array['testes automatizados']),
  ('Git', array['versionamento']),
  ('Figma', array['prototipagem', 'design visual', 'design system'])
) as v(nome, palavras)
where t.nome = v.nome;

commit;
