# Ambiente fictício da demonstração

Um time, oito liderados e um projeto no Jira, tudo fictício ([ADR 0007](../adr/0007-so-gemini-e-dados-ficticios.md)). O Jira traz só chave, título, responsável e status de cada card; os registros dos cards (tecnologias, dificuldade, barreira e ajuda) vêm prontos num script SQL ([ADR 0014](../adr/0014-registro-do-card-no-orbitta.md)), para que a sincronização produza evidências, desafios, barreiras e respostas do copiloto. Datas não importam: os cards podem ter sido criados todos no mesmo dia.

## Elenco

Empresa: Nebulosa Tecnologia. Líder técnica: **Helena Prado**. Time: **Órion**. Projeto no Jira: **Portal Vega**, chave `VEGA`.

| Liderado | Cargo e perfil técnico | Vínculo | O que demonstra |
|---|---|---|---|
| Ana Ribeiro | Estagiário de Desenvolvimento em Desenvolvimento Web | estagiário | Desafio individual em Docker (3 cards com dificuldade 4 ou 5, um deles com ajuda da Íris), trilha, comprovação ao vivo, um card a fazer e relatório de estágio |
| Bruno Tavares | Dev I em Desenvolvimento Web | efetivo | Desafio em Jest (dificuldade 4 e 5, com ajuda da Carla) que, somado ao do Diego, vira desafio do time |
| Carla Mendes | Dev II em Desenvolvimento Web | efetivo | Jest fácil em 4 cards e ajudas ao Bruno e ao Diego: é quem o copiloto indica para "quem pode ajudar em testes?" |
| Diego Farias | Dev I em Desenvolvimento Web | efetivo | Segunda pessoa com desafio em Jest |
| Elisa Moura | Dev I em Desenvolvimento Web | efetivo | React e Figma; um card em andamento com barreira de acesso ainda aberta; um card concluído sem registro |
| Felipe Rocha | Dev II em Desenvolvimento Web | efetivo | Node.js e PostgreSQL; um card concluído sem registro; registra um card ao vivo (passo 1 do roteiro) |
| Gabriel Souza | Dev I em Desenvolvimento Web | efetivo | PostgreSQL com uma só dificuldade alta (não vira desafio); um card concluído sem registro |
| Íris Costa | Especialista I em Desenvolvimento Web | efetivo | Docker e arquitetura fáceis: referência para a trilha da Ana |

Os registros trazem barreiras (obstáculos de fora do time) de 5 categorias, com o tempo travado de cada uma: acesso ou permissão, ambiente ou ferramenta fora do ar, dependência de outro time, cliente ou fornecedor, rede ou infraestrutura. Com 8 liderados, o time passa do mínimo de 5 pessoas e os agregados aparecem.

Limite: com um time só, o passo 9 do roteiro do PRD ("o time B aparece somado à área") não tem como ser mostrado. O resumo executivo mostra o time Órion sem nomes.

## Passo a passo

Os e-mails usam apelidos do seu Gmail: `SEU_EMAIL+ana@gmail.com` chega na sua própria caixa. Troque `SEU_EMAIL` pelo seu usuário do Gmail onde aparecer.

### 1. Modelos de cargo (no ORBITTA, como RH)

O modelo de cada cargo tem duas camadas ([ADR 0009](../adr/0009-escada-e-perfis-tecnicos.md)). Em Modelos de cargo:

1. **Escada de carreira:** clique em "Gerar escada com IA". Os cargos já cadastrados (Estagiário de Desenvolvimento, Dev I, Dev II, Especialista I e Especialista II) ficam como estão; a IA completa a grade de comportamentos. Revise e aprove.
2. **Perfis técnicos:** gere e aprove o perfil **Desenvolvimento Web**. Se quiser uma base comum a todos, gere também Engenharia de Software e marque "Base comum a todos os cargos".
3. Confira em **Modelos valendo** que existe "Dev I" (e os demais degraus) em Desenvolvimento Web.

Sem isso, os cargos não aparecem no cadastro de liderado.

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
3. Escolha o projeto `VEGA` e a codificação UTF-8. Mapeie as colunas: `Summary` para Resumo, `Issue Type` para Tipo (Task = Tarefa), `Assignee` para Responsável (por e-mail) e `Status` para Status. Nos valores de status, ligue `Done` a Concluído, `In Progress` a Em andamento e `To Do` a A fazer (o nome exato muda com o idioma do Jira).
4. Confira no quadro: 37 cards em Concluído, 2 em Em andamento (Ana e Elisa) e 1 em A fazer (Ana).

São 40 cards, sem nada na descrição: o ORBITTA só lê chave, título, responsável e status.

### 5. Token do Jira (no seu terminal, nunca no chat)

1. Crie um token de API em id.atlassian.com > Segurança > Tokens de API.
2. Grave os segredos no Supabase:

```bash
npx supabase secrets set JIRA_BASE_URL=https://SEU-SITE.atlassian.net JIRA_EMAIL=seu-email-do-jira JIRA_API_TOKEN=o-token --project-ref pclufojvsrghgbqehtje
```

### 6. Time e liderados (no ORBITTA, como Helena)

1. Entre com o e-mail da Helena e a senha temporária, e troque a senha.
2. Crie o time **Órion** com a chave do projeto `VEGA` e clique em "testar conexão".
3. Cadastre os 8 liderados da tabela do elenco, com o cargo e o perfil técnico da tabela e o e-mail `SEU_EMAIL+nome@gmail.com` (sem acento: `+iris`). Em "Usuário no Jira", use o mesmo e-mail: é ele que liga os cards à pessoa.
4. Anote as senhas temporárias. A Ana precisa entrar na demonstração (trilha e comprovação).

### 7. Primeira avaliação e quadro

1. Entre como cada liderado, troque a senha e faça a autoavaliação em Autoavaliação (uns 5 minutos cada). Na primeira vez de cada cargo, a IA prepara as situações; sem a IA, elas saem da rubrica.
2. Entre como Helena e, em Time, clique em Avaliar em cada liderado. Use "Sugerir rascunho com IA", ajuste e conclua. Para a demonstração bastam a Ana e mais quatro; fazer os 8 deixa o painel completo.
3. No Painel, clique em "Sincronizar agora". Essa primeira leitura traz os 40 cards, com título e status. Se avisar cards sem responsável ligado ao time, confira o campo "Usuário no Jira" de cada liderado: precisa ser o mesmo e-mail do convite no Jira.
4. Rode [demonstracao/registros-card-sql-editor.sql](demonstracao/registros-card-sql-editor.sql) no SQL Editor do Supabase. A consulta do fim lista os 36 registros; todos devem sair com `registrado = true`.
5. Clique de novo em "Sincronizar agora". Agora a sincronização grava as evidências dos registros e recalcula desafios, trilhas e maturidade. Confira: desafio da Ana em Docker, desafio do time em Jest (Bruno e Diego), 5 categorias de barreira com os dias travados e, em "Cards concluídos sem registro", Elisa, Felipe e Gabriel com 1 card cada.

### 8. Trilha e comprovação

Antes, rode `docs/equipe/trilha-sql-editor.sql` no SQL Editor (uma vez).

1. A sincronização do passo 7 já monta as trilhas. Entre como Ana e abra Trilha: Docker aparece como etapa de desafio, com o conteúdo da documentação oficial e o tema que travou nos cards.
2. Marque "Concluí este passo" em Entender, Praticar e Aplicar. O passo Comprovar fica esperando um card.
3. No Jira, crie um card novo da Ana, "Containerizar o serviço de relatórios", e mova para Concluído. Como Helena, clique em "Sincronizar agora" para o card chegar ao ORBITTA.
4. Como Ana, em Meus cards, clique em "Fechar registro" no card novo: tecnologia Docker, dificuldade 2, barreira nenhuma. A mensagem confirma o registro, e a etapa é comprovada na hora.
5. Volte como Ana em Trilha: o ponto de luz acende no mapa, a etapa vai para Comprovadas com o link do card e o desafio some de "Próximas rotas" no Início.
6. Para mostrar o pedido de ajuste: como Ana, "Pedir ajuste" numa etapa; como Helena, abra a ficha da Ana e escolha "Manter a etapa" ou "Trocar por outra".

## Cards criados ao vivo

Não estão no CSV. Crie no Jira durante a apresentação, na ordem do roteiro, mova para Concluído e sincronize como Helena; o registro é feito no ORBITTA, em Meus cards.

**Passo 1 do roteiro** (responsável: Felipe Rocha), "Endpoint de busca de produtos". Como Felipe, em Meus cards, "Fechar registro": Node.js e PostgreSQL, dificuldade 2, barreira nenhuma, ajuda de ninguém. O registro aparece como evidência, com link para o card (passo 2).

**Passo 5 do roteiro** (responsável: Ana Ribeiro, depois que a trilha dela estiver aberta), "Containerizar o serviço de relatórios". Como Ana, em Meus cards: Docker, dificuldade 2, barreira nenhuma.

O card tem a mesma tecnologia do desafio e dificuldade menor: a etapa fecha e o desafio vira "superado".

## Como o conector funciona

- O conector pede ao Jira só os campos `summary`, `status`, `assignee` e as datas de atualização e de conclusão; a descrição não é lida. O status vem do `statusCategory` (a fazer, em andamento, concluído), então vale para qualquer nome de coluna.
- O responsável chega pelo `accountId`. Para ligar o card à pessoa, o conector compara `pessoas.usuario_jira` com o e-mail, o nome ou o `accountId` do card e, se preciso, busca o usuário no Jira pelo e-mail (o token é de uma administradora, que enxerga os e-mails).
- Só o responsável pelo card consegue registrá-lo em Meus cards.
