# Ambiente fictício da demonstração

Um time, oito liderados e um projeto no Jira, tudo fictício ([ADR 0007](../adr/0007-so-gemini-e-dados-ficticios.md)). Os cards já trazem o bloco ORBITTA preenchido, para que a sincronização produza evidências, barreiras, impedimentos e respostas do copiloto. Datas não importam: os cards podem ter sido criados todos no mesmo dia.

## Elenco

Empresa: Nebulosa Tecnologia. Líder técnica: **Helena Prado**. Time: **Órion**. Projeto no Jira: **Portal Vega**, chave `VEGA`.

| Liderado | Cargo | Vínculo | O que demonstra |
|---|---|---|---|
| Ana Ribeiro | Estagiário de Desenvolvimento | estagiário | Barreira individual em Docker (3 cards com dificuldade 4 ou 5), trilha, comprovação ao vivo e relatório de estágio |
| Bruno Tavares | Desenvolvedor Júnior | efetivo | Barreira em Jest (dificuldade 4 e 5) que, somada à do Diego, vira barreira do time |
| Carla Mendes | Desenvolvedor Pleno | efetivo | Jest fácil em 4 cards: é quem o copiloto indica para "quem pode ajudar em testes?" |
| Diego Farias | Desenvolvedor Júnior | efetivo | Segunda pessoa com barreira em Jest |
| Elisa Moura | Desenvolvedor Júnior | efetivo | React e Figma; um bloco sem a linha de fim (aviso de bloco fora do formato) |
| Felipe Rocha | Desenvolvedor Pleno | efetivo | Node.js e PostgreSQL; um card sem bloco (aviso) |
| Gabriel Souza | Desenvolvedor Júnior | efetivo | PostgreSQL com uma só dificuldade alta (não vira barreira); um bloco com dificuldade em texto (aviso) |
| Íris Costa | Desenvolvedor Sênior | efetivo | Docker e arquitetura fáceis: referência para a trilha da Ana |

Os cards trazem impedimentos de 5 categorias: acesso ou permissão, ambiente ou ferramenta fora do ar, dependência de outro time, cliente ou fornecedor, rede ou infraestrutura. Com 8 liderados, o time passa do mínimo de 5 pessoas e os agregados aparecem.

Limite: com um time só, o passo 9 do roteiro do PRD ("o time B aparece somado à área") não tem como ser mostrado. O resumo executivo mostra o time Órion sem nomes.

## Passo a passo

Os e-mails usam apelidos do seu Gmail: `SEU_EMAIL+ana@gmail.com` chega na sua própria caixa. Troque `SEU_EMAIL` pelo seu usuário do Gmail onde aparecer.

### 1. Modelos de cargo (no ORBITTA, como RH)

Hoje só o Desenvolvedor Júnior tem modelo aprovado. Gere e aprove o modelo de:

- Estagiário de Desenvolvimento;
- Desenvolvedor Pleno;
- Desenvolvedor Sênior.

Sem isso, esses cargos não aparecem no cadastro de liderado.

### 2. Convite da líder (no ORBITTA, como RH)

Em Líderes, convide **Helena Prado** com `SEU_EMAIL+helena@gmail.com`. Anote a senha temporária.

### 3. Jira

1. Crie um site gratuito em atlassian.com (plano Free, até 10 usuários). Você entra como administradora.
2. Crie o projeto **Portal Vega** (modelo Kanban ou Scrum, tanto faz) com a chave `VEGA`.
3. Em Configurações > Gerenciamento de usuários, convide os 8 liderados: `SEU_EMAIL+ana@gmail.com`, `+bruno`, `+carla`, `+diego`, `+elisa`, `+felipe`, `+gabriel`, `+iris`. Com você, são 9 usuários.
4. Se o Jira não deixar atribuir cards a quem só foi convidado, aceite os convites (chegam todos na sua caixa) e, ao aceitar, use o nome completo da pessoa.

### 4. Importar os cards

1. Abra [demonstracao/cards-jira.csv](demonstracao/cards-jira.csv) num editor de texto e troque `SEU_EMAIL` pelo seu usuário do Gmail (substituir todos). Salve em UTF-8.
2. No Jira, use a importação de CSV (no projeto, menu de importar itens; ou Configurações > Sistema > Importação de sistemas externos > CSV). O caminho exato muda conforme a versão do Jira.
3. Escolha o projeto `VEGA` e a codificação UTF-8. Mapeie as colunas: `Summary` para Resumo, `Issue Type` para Tipo (Task = Tarefa), `Assignee` para Responsável (por e-mail) e `Description` para Descrição.
4. Confira um card da Ana: a descrição deve ter as linhas do bloco, uma por linha. O Jira pode trocar `---` por travessão; o leitor do bloco aceita isso.

São 40 cards; 3 deles estão fora do formato de propósito.

### 5. Token do Jira (no seu terminal, nunca no chat)

1. Crie um token de API em id.atlassian.com > Segurança > Tokens de API.
2. Grave os segredos no Supabase:

```bash
npx supabase secrets set JIRA_BASE_URL=https://SEU-SITE.atlassian.net JIRA_EMAIL=seu-email-do-jira JIRA_API_TOKEN=o-token --project-ref pclufojvsrghgbqehtje
```

### 6. Time e liderados (no ORBITTA, como Helena)

1. Entre com o e-mail da Helena e a senha temporária, e troque a senha.
2. Crie o time **Órion** com a chave do projeto `VEGA` e clique em "testar conexão".
3. Cadastre os 8 liderados da tabela do elenco, com o e-mail `SEU_EMAIL+nome@gmail.com` (sem acento: `+iris`). Em "Usuário no Jira", use o mesmo e-mail: é ele que liga os cards à pessoa.
4. Anote as senhas temporárias. A Ana precisa entrar na demonstração (trilha e comprovação).

### 7. Depois que o fluxo 4 e a sincronização existirem

- Primeira avaliação: autoavaliação de cada liderado e avaliação comportamental da Helena. Para a demonstração bastam a Ana e mais quatro, mas fazer os 8 deixa o painel completo.
- Sincronizar o quadro uma vez antes da apresentação e conferir: barreira da Ana em Docker, barreira do time em Jest, 5 categorias de impedimento e 3 avisos de bloco fora do formato.

## Cards criados ao vivo

Não estão no CSV. Crie durante a apresentação, na ordem do roteiro.

**Passo 1 do roteiro** (responsável: Felipe Rocha), "Endpoint de busca de produtos":

```
--- ORBITTA ---
descrição: buscar produtos por nome e categoria
prioridade: média
tecnologias: Node.js, PostgreSQL
dificuldade: 2
impedimento externo: nenhum
--- fim ---
```

**Passo 5 do roteiro** (responsável: Ana Ribeiro, depois que a trilha dela estiver aberta), "Containerizar o serviço de relatórios":

```
--- ORBITTA ---
descrição: criar Dockerfile e compose do serviço de relatórios
prioridade: média
tecnologias: Docker
dificuldade: 2
impedimento externo: nenhum
--- fim ---
```

O card tem a mesma tecnologia da barreira e dificuldade menor: a etapa fecha e a barreira vira "superada".

## Para quem implementa o conector e o leitor

- O editor do Jira pode guardar `---` como travessão (`—`) ou como linha horizontal. O leitor aceita as duas formas nas linhas de abertura e de fim.
- O responsável chega pelo `accountId`. Para ligar o card à pessoa, o conector busca o usuário pelo e-mail gravado em `pessoas.usuario_jira` (o token é de uma administradora, que enxerga os e-mails).
- A demonstração não usa a linha `ajuda`; ela segue opcional no formato do bloco.
