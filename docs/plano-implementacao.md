# Plano de implementação do ORBITTA

- Versão: 1.0, 5 dez. 2026
- Base: [PRD](PRD.md), [modelo de dados](modelo-de-dados.md), [identidade visual](identidade-visual.md) e o código atual do branch `dev`
- Execução e prazos: [plano de refatoração](plano-refatoracao.md) e [backlog](backlog.md)

Este documento descreve como implementar a nova proposta do produto a partir do que já existe. A ingestão de dados começa pelo RH, e os modelos de cargo são montados a partir de cargos reais da empresa, com cada competência ligada a uma fonte verificável.

Decisões da equipe em 5/12/2026:

1. A primeira avaliação é a autoavaliação guiada do liderado mais a avaliação comportamental do líder. A parte técnica vem só de evidências ([ADR 0004](adr/0004-primeira-avaliacao-sem-nota-tecnica.md)).
2. A informação do RH chega por documentos. Os modelos de cargo saem deles, cruzados com a CBO e a SFIA; a IA gera, o RH edita na plataforma em cards de competência, mudando o peso de cada uma, e aprova ([ADR 0005](adr/0005-ingestao-comeca-pelo-rh.md)).
3. O RH convida os líderes e cuida de cargos e modelos; o líder cria o próprio time e cadastra os liderados.

## Trilha e comprovação (8/12/2026, seção 7)

| Parte | Onde está |
|---|---|
| Esquema: catálogo de conteúdos (documentação oficial), trilhas, etapas (no máximo 3 ocupando), comprovações; `pode_ver()` com `'trilha'` | `supabase/migrations/20261209120000_trilha_e_comprovacao.sql` (para rodar: `docs/equipe/trilha-sql-editor.sql`) |
| Regras puras e testadas: montagem (desafio, depois necessidade do time, depois 1 interesse), escolha do conteúdo, comprovação por card | `supabase/functions/_shared/dominio/trilha.ts` (`trilha.test.ts`) |
| Gravação: comprovação vira evidência `etapa` (força 4) com o link do card e supera o desafio; o desafio do time fecha quando ninguém tem mais o individual aberto | `supabase/functions/_shared/trilha.ts`, chamada no fim de `sincronizar-jira` |
| Edge Function | `trilha`: montar, avançar passo, pausar, retomar, pedir ajuste (liderado); responder ajuste (líder) |
| Telas | Liderado: `/liderado/trilha` (rota de voo: mapa orbital, conquistas e etapas). Líder: seção Trilha na ficha `/lider/time/:pessoaId` |

A trilha é montada em código, sem chamar a IA: o tema que a IA já extraiu na sincronização entra no objetivo e no passo "praticar". O último passo não se marca à mão: um card mais novo que a etapa, com a mesma tecnologia e dificuldade até 3, comprova a etapa na sincronização seguinte. Ficam para depois: comprovação por mini projeto ou certificado (a tabela já aceita), trilha compartilhada pelo desafio do time (RF21) e a tela do RH para o catálogo.

## Situação em 8/12/2026

Fluxos 4 e 5 (seções 6 e 7) implementados no branch `fluxo-4-5/avaliacao-e-sincronizacao`:

| Parte | Onde está |
|---|---|
| Esquema: perguntas, autoavaliações, interesses, avaliações comportamentais, cards, registros do bloco, sincronizações, evidências, desafios (tabela `barreiras`), maturidade, catálogo de tecnologias e a função única de visibilidade `pode_ver()` | `supabase/migrations/20261208143105_avaliacao_e_quadro.sql` (aplicada em 8/12) |
| Regras puras e testadas: leitor do bloco (12 exemplos), descrição do Jira (ADF), tecnologias, desafios, barreiras, maturidade, autoavaliação | `supabase/functions/_shared/dominio/` (`quadro.test.ts`, `avaliacao.test.ts`) |
| Edge Functions | `autoavaliacao`, `avaliacao-comportamental`, `sincronizar-jira` (e `testar-jira` sobre o novo `_shared/jira.ts`) |
| Telas | Liderado: `/liderado` (estrela em formação) e `/liderado/autoavaliacao`. Líder: `/lider` (painel com estados inativo e ativo), `/lider/time` (situação da primeira avaliação), `/lider/avaliacoes/:pessoaId`, `/lider/time/:pessoaId` (ficha com as evidências) |
| Testes de visibilidade | `supabase/tests/visibilidade_avaliacao_quadro.sql` (12 de 12 no banco remoto, com rollback) |

Decisões desta etapa: o cálculo da maturidade está no [ADR 0008](adr/0008-calculo-da-maturidade.md). Sem a IA, as perguntas da autoavaliação saem da própria rubrica e a sugestão comportamental repete a autoavaliação, para a primeira avaliação nunca travar. A sincronização lê todos os cards na primeira vez e, depois, os alterados desde a última (com um dia de folga). Ficam para depois: a sincronização diária pelo `pg_cron` (hoje só o botão "sincronizar agora"), a linha `ajuda` como evidência, o relatório de estágio e a comprovação que supera desafios (fluxo da trilha).

## Situação em 6/12/2026

Implementados no código (fluxos das seções 3, 4 e 5): ingestão pelo RH, primeiro acesso do líder e cadastro de liderado. Migrações aplicadas no banco em 5/12. Para terminar de ativar (Edge Functions, segredos e conta do RH), siga [equipe/ativar-fluxos-rh-lider.md](equipe/ativar-fluxos-rh-lider.md).

| Parte | Onde está |
|---|---|
| Esquema novo: organização, RH e carreira, referências CBO e SFIA 9 conferidas | `supabase/migrations/20261205222815` a `...222933` (aplicadas no banco em 5/12) |
| Testes de acesso (42 casos: RH, líder, liderado, outra empresa, sem login) | `supabase/tests/acesso_fluxos_rh_lider.sql` |
| Regras de domínio puras e testadas (fontes, modelo, proposta, senha, texto) | `supabase/functions/_shared/dominio/` |
| Envoltório único das Edge Functions, módulo único de IA, contas | `supabase/functions/_shared/` |
| Edge Functions | `ler-documentos-rh`, `gerar-modelo-cargo`, `convidar-lider`, `criar-liderado`, `remover-liderado`, `testar-jira` |
| Site: RH, líder, liderado; sessão com perfis; menu por perfil | `src/features/`, `src/shared/`, `src/context/AuthContext.tsx` |

Diferenças em relação ao texto deste plano:

- O cliente tipado (`src/shared/lib/supabase.ts`) e os tipos gerados cobrem só o esquema novo. As telas antigas saíram de `dev` e `main` e estão no branch `release-1.0`.
- O `AuthContext` ficou em `src/context/` e carrega só o esquema novo: cada pessoa vai para `/rh`, `/lider` ou `/liderado`; conta sem cadastro em `pessoas` vai para `/sem-cadastro`.
- O painel do líder no esquema novo fica sempre inativo até o fluxo de primeira avaliação (seção 6) existir; `src/features/painel/estado.ts` já decide o estado pela contagem de avaliações concluídas.
- A paleta centralizada e o `ChartCard` (seção 8.2) ficam para o fluxo de primeira avaliação, quando o estado ativo passa a existir. Por ora, os dois gráficos mantidos usam a prop `empty`, e o gráfico de barras não anima no estado inativo.
- O líder também é convidado com o usuário do Jira, para ligar os cards dele quando necessário.
- Os modelos de cargo organizam as competências em categoria > especialização > competência (migração `20261206003152_hierarquia_competencias`, aplicada em 6/12). A IA classifica cada competência que gera; o editor agrupa os cards nessa hierarquia, e o RH classifica ou muda a classificação de cada competência. Padrão, pelo exemplo da equipe: Desenvolvimento Web (categoria, a área ampla) > Backend (especialização, a frente de trabalho) > Autenticação (competência, habilidade concreta com nome de até 4 palavras); catálogo base ajustado em `20261206181910` e `20261206181932`.

## 1. Visão geral

O ORBITTA transforma o trabalho real do quadro ágil em desenvolvimento do liderado. A ingestão de dados acontece em três camadas, nesta ordem:

1. **RH (referência):** o RH entra com **documentos** (missão, valores, descrições de cargo, plano de carreira). A partir deles, a IA identifica os cargos reais e gera um **modelo de cargo** por cargo e nível, com competências e uma rubrica de ações observáveis, cada uma com a fonte citada (documento do RH, código CBO ou habilidade SFIA). O RH ajusta o modelo na plataforma, em **cards de competência**, mudando o **peso** de cada uma. Só modelos aprovados pelo RH entram nos cálculos.
2. **Líder (estrutura):** cria o time, liga o quadro do Jira e cadastra os liderados, escolhendo o cargo entre os modelos aprovados.
3. **Pessoas e trabalho (evidências):** autoavaliação do liderado, avaliação comportamental do líder e, todos os dias, os blocos ORBITTA lidos dos cards. Tudo vira evidência com origem; a maturidade e a prontidão são calculadas em código sobre a rubrica.

O painel do líder existe desde o primeiro acesso, em **estado inativo** (cinza), e fica **ativo** (cores da marca) quando a primeira avaliação de um liderado é concluída.

## 2. Arquitetura e organização do projeto

### 2.1 Camadas

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Site | React, Vite, TanStack Query, shadcn/ui, Recharts (Vercel) | Telas por perfil; nenhuma regra de negócio, nenhuma chave secreta |
| API de dados | Supabase (PostgREST) com RLS | Leitura e escrita simples, sempre filtradas pela função de visibilidade |
| Backend | Supabase Edge Functions (Deno) | IA, Jira, criação de usuários, cálculos; usa o token de quem chamou |
| Regras de domínio | TypeScript puro em `supabase/functions/_shared/dominio/` | Leitor do bloco, desafios, maturidade, comprovação, rubrica; testado no Vitest |
| Banco | Postgres com migrações versionadas, `pg_cron` | Esquema, RLS, `pode_ver()`, agenda da sincronização diária |
| IA | Módulo único `_shared/ia.ts`, com adaptadores em `_shared/ia/`: Gemini gratuito no MVP, Claude pronto ([ADR 0006](adr/0006-ia-gratuita-no-mvp.md)) | Toda chamada passa por ele, grava `uso_ia`, remove emojis, tem tempo limite e recusa dados de pessoas no plano gratuito |

### 2.2 Pastas

```
src/
  app/            App.tsx (rotas lazy), providers, RotaProtegida por perfil
  features/       uma pasta por domínio, sempre com a mesma forma:
    <dominio>/
      api.ts        chamadas ao Supabase (única camada que importa o cliente)
      hooks.ts      useQuery / useMutation com chaves de query-keys.ts
      schemas.ts    zod (formulários e respostas das Edge Functions)
      components/   componentes do domínio
      pages/        telas do domínio
    auth/ rh/ time/ avaliacao/ painel/ evidencias/ trilha/ copiloto/ relatorios/
  shared/
    ui/           shadcn (hoje em src/components/ui)
    graficos/     ChartCard, paleta por estado, gráficos genéricos
    lib/          supabase.ts, database.types.ts (gerado), query-keys.ts, invokeFunction.ts
supabase/
  migrations/     uma por domínio
  functions/
    _shared/      handler.ts, cors.ts, cliente.ts, ia.ts, erros.ts, dominio/*.ts
    gerar-modelo-cargo/ criar-liderado/ gerar-autoavaliacao/ sugerir-comportamental/
    jira-sync/ trilha/ copiloto/ relatorio/
  tests/          pgTAP (visibilidade e regras que protegem pessoas)
  seed.sql        dados fictícios da demonstração e referências CBO/SFIA
```

### 2.3 Regras de código (DRY e código limpo)

- **Tipos gerados, não escritos à mão.** `database.types.ts` (Supabase CLI) substitui `src/types/mer.ts` e as conversões manuais de `id` para `id_usuario` do `AuthContext`.
- **Um só caminho para cada coisa:**
  - Edge Functions: `_shared/handler.ts` resolve CORS, método, autenticação e erro em JSON. Hoje `create-liderado` e `delete-liderado` repetem cerca de 40 linhas cada.
  - Chamadas do site às Edge Functions: `invokeFunction<T>(nome, corpo)`, com tempo limite e mensagem de erro. Hoje `Team.tsx`, `MemberDetail.tsx` e `userService.ts` chamam `functions.invoke` cada um do seu jeito.
  - Chaves de cache: `query-keys.ts`; toda mutação invalida as chaves que afeta.
  - Cores e estados dos gráficos: `shared/graficos/paleta.ts` (seção 8).
- **Regras de negócio em funções puras** (`dominio/`), sem acesso a banco nem a rede; as Edge Functions só buscam dados, chamam a regra e gravam.
- **`AuthContext` só com sessão, pessoa e perfis.** Os dados de cada tela saem dele e viram hooks em `features/*/hooks.ts`.
- **Sem catálogo duplicado.** `mockData.ts` e `evaluationTemplates.ts` saem; o catálogo vem do banco por `useCatalogo()`.

### 2.4 O que já existe e como é reaproveitado

| Existente | Destino |
|---|---|
| `AuthContext.tsx` com a correção de login de 5/12 | Mantém o fluxo de sessão (callback síncrono, perfil uma vez por usuário); perde os dados de time; ganha a lista de perfis |
| `ProtectedRoute.tsx`, `DashboardLayout.tsx`, `Sidebar.tsx` | Mantidos; `allowedRole` vira `perfis` e o menu é montado pelos perfis |
| `Login.tsx`, `SetNewPassword.tsx`, `Settings.tsx`, `Landing.tsx` | Mantidos; `SetNewPassword` continua no primeiro acesso de quem recebeu senha temporária |
| `Team.tsx` (formulário com zod, lista, busca) | Mantido; o formulário perde sexo e data de nascimento e ganha vínculo, cargo aprovado e usuário do Jira |
| `Evaluation.tsx` (abas, notas por competência, radar) | Vira a avaliação comportamental: as notas de 1 a 4 viram a escolha do nível da rubrica |
| `MaturityQuadrantChart` (Matriz de Competências) | Mantido; eixo X passa a ser o nível técnico por evidência, eixo Y o comportamental da avaliação semestral |
| `CompetencyBarsChart` (Desempenho por Competência) | Mantido; mostra quantas pessoas demonstraram cada competência, em vez de média |
| `DistributionPieChart` | Fica só a aba de maturidade (contagem por nível); saem Gênero e Faixa etária |
| `RecentEvaluationsSection`, `KnowledgeGapsSection` | Viram "Atividade recente" e "Origem dos gaps" |
| Prop `empty` dos gráficos | Vira `estado: "inativo" \| "ativo"`, com cores centralizadas |
| `create-liderado` | Vira `criar-liderado` sobre o `handler.ts`, gravando no esquema novo |
| Tabela `template_competencia` (peso de 1 a 3 por cargo e competência) e catálogo `competencia` do banco atual | A ideia do peso continua em `modelo_competencias.peso`, na mesma escala; as 36 competências atuais entram no seed como catálogo inicial |
| Cards da aba Time e da comparação (`ComparisonMemberCard`) | O mesmo padrão visual de card é a base do `CompetenciaCard` do editor de modelos |
| `supabase/migrations/20261205180000_correcao_seguranca.sql` | Aplicada antes de tudo (o site atual continua no ar até a virada) |

## 3. Fluxo de ingestão pelo RH (primeiro na ordem)

A informação do RH chega por **documentos**, não por formulários. O RH só digita para confirmar ou corrigir o que a plataforma leu.

**A plataforma funciona com o mínimo.** Muitas empresas só têm o documento de missão e valores. Nesse caso, a conferência propõe missão e valores, o RH parte de uma trilha padrão de cargos de tecnologia (ou digita os cargos da empresa), e o modelo de cada cargo sai da ocupação CBO, das habilidades SFIA, dos valores da empresa e da posição do cargo na trilha. Descrições de cargo e plano de carreira, quando existem, têm prioridade e são citadas como fonte. A missão e os valores cadastrados também valem como fonte, mesmo sem documento enviado.

1. **Primeiro acesso do RH.** A equipe cria a empresa e a conta do RH no seed (sem tela de autocadastro). O RH entra e vê um assistente com o progresso salvo.
2. **Envio de documentos:** PDFs ou textos (missão e valores, descrições de cargo, plano de carreira, código de conduta) vão para o bucket `documentos-rh` (acesso só do RH). `ler-documentos-rh` extrai o texto e guarda em `documentos_rh.texto` (documento da empresa, sem dado pessoal).
3. **Leitura dos documentos (IA):** a mesma função propõe, com o trecho de origem de cada item:
   - missão e valores da empresa;
   - os cargos reais encontrados (nome, ordem do nível, área) e a ocupação CBO mais próxima de cada um, escolhida da lista de `referencias_publicas`. Exemplo: "Desenvolvedor júnior" com CBO 2124-05 (Analista de desenvolvimento de sistemas). Estagiário usa a CBO da área de destino, no nível SFIA mais baixo.

   O RH confirma, corrige ou acrescenta numa tela de conferência, com cada item em card ao lado do trecho do documento.
> **Atualização de 8 dez. 2026 ([ADR 0009](adr/0009-escada-e-perfis-tecnicos.md)):** os passos 4 a 6 passam a ser feitos em duas camadas. A Edge Function `modelos-carreira` gera a **escada de carreira** (degraus, com os cargos do RH fixos e os que faltam sugeridos pela IA, e o peso de 1 a 4 e o nível esperado de cada comportamento SFIA em cada degrau) e os **perfis técnicos** (uma categoria inteira, com peso e rubrica). Ao aprovar uma camada, `compor_modelos()` monta o modelo aprovado de cada degrau e perfil. A tela mostra as fontes que a IA lê e o modelo que responde. O editor por cargo abaixo continua para os modelos antigos.

4. **Gerar o modelo (IA):** `gerar-modelo-cargo` recebe o cargo confirmado, os textos do RH, a descrição CBO e as habilidades SFIA da tabela `referencias_publicas`, e devolve JSON validado por zod:
   - competências técnicas e comportamentais, cada uma com `fontes` (id do documento e trecho, código CBO ou código SFIA) e um **peso sugerido** de 1 a 3, justificado pela fonte (por exemplo, citada como essencial na descrição do cargo);
   - rubrica por competência e nível (M1 a M4), em ações observáveis.

   O prompt proíbe competência sem fonte; a validação rejeita o JSON se alguma fonte não existir em `documentos_rh` ou em `referencias_publicas`. É isso que torna o modelo "verdadeiro": nada é inventado sem origem verificável.
5. **Editor do modelo em cards:** cada competência do modelo é um card com nome, tipo (técnica ou comportamental), fontes, rubrica dos níveis e o **peso** (1 = complementar, 2 = importante, 3 = essencial), mudado direto no card. No editor, o RH pode:
   - mudar o peso de cada competência;
   - editar o texto da rubrica;
   - remover um card, ou acrescentar uma competência do catálogo ou nova (competência nova sem fonte fica marcada "definida pelo RH", e essa marcação é a fonte dela);
   - ver o resumo do modelo: quantas competências por tipo e a soma dos pesos.
6. **Aprovação e versões:** aprovar cria uma versão (`modelos_cargo.versao`) e congela a anterior; só a versão aprovada entra nos cálculos (RF11). Editar um modelo aprovado abre um rascunho da próxima versão, sem mexer no que está valendo. Ao aprovar a nova versão, a maturidade e a prontidão de quem está naquele cargo são recalculadas (seção 7).
7. **Convite aos líderes:** o RH cadastra cada líder técnico (nome, e-mail, área); `convidar-lider` cria o usuário com senha temporária e o perfil `lider`.

**Como o peso entra nos cálculos.** A prontidão para o próximo nível é a média ponderada, pelo peso de cada competência do modelo, das competências demonstradas com evidência. Uma competência essencial (peso 3) conta três vezes mais que uma complementar (peso 1). O peso nunca transforma falta de evidência em nota baixa: competência sem oportunidade continua "não observada" e fica fora da conta (regra 10.4). O peso também ordena os cards da progressão do liderado e a prioridade das etapas da trilha.

**Referências públicas no seed.** `referencias_publicas` traz as ocupações CBO e as habilidades SFIA usadas pelos cargos de tecnologia (códigos e textos conferidos nos sites oficiais antes de entrar no seed). A IA escolhe dentro dessa lista, em vez de lembrar de memória.

## 4. Fluxo de primeiro acesso do líder

1. O líder recebe o convite, entra com a senha temporária e troca a senha (`SetNewPassword`, reaproveitado).
2. **Assistente do time:** nome do time e chave do projeto no Jira; o botão "testar conexão" chama `jira-sync` em modo de teste.
3. O líder cai no **painel completo em estado inativo**: todos os cartões e gráficos aparecem, em cinza e sem animação, com a mensagem "Cadastre seu primeiro liderado para começar".
4. Uma lista de próximos passos no topo do painel: criar time, cadastrar liderados, aguardar as autoavaliações, fazer as avaliações comportamentais. Cada item some quando concluído.

## 5. Fluxo de cadastro de liderado (pelo líder)

1. Na aba Time, "Adicionar liderado" abre o formulário reaproveitado de `Team.tsx`: nome, e-mail, vínculo (`estagiario` ou `efetivo`), cargo (só cargos com modelo aprovado) e usuário do Jira (para ligar os cards à pessoa).
2. `criar-liderado` (Edge Function): confere que quem chama é líder do time, cria o usuário com senha temporária, grava `pessoas`, `perfis` (`liderado`) e `membros_time`. Tudo numa transação; se algo falha, desfaz o usuário criado.
3. O liderado aparece na lista com o estado **"Aguardando primeira avaliação"**, com dois indicadores: autoavaliação (pendente ou feita) e avaliação comportamental (pendente ou feita).
4. O líder pode reenviar o convite ou remover o liderado (`remover-liderado`, que segue a regra de saída: apaga dados individuais, mantém agregados).

## 6. Fluxo de primeira avaliação

A primeira avaliação tem duas partes, que podem acontecer em qualquer ordem. Ela fica **concluída** quando as duas terminam.

**Parte 1, autoavaliação técnica (liderado)** ([ADR 0010](adr/0010-autoavaliacao-so-tecnica.md)):
1. No primeiro acesso, depois de trocar a senha, o liderado vê a autoavaliação.
2. Primeiro, as competências técnicas do modelo do cargo (obrigatórias): em cada uma, escolhe a frase da régua (M1 a M4, sem mostrar o código) que descreve o que faz hoje, ou "ainda não conheço".
3. Depois, se quiser, escolhe uma categoria e uma especialização do catálogo técnico da empresa e declara as competências que conhece; pode trocar de categoria quantas vezes quiser.
4. Em qualquer competência, "quero aprender" vira interesse para a trilha (até 10).
5. Cada nível declarado vira **evidência fraca** (força 1, tipo `autoavaliacao`), que nunca sobe nível sozinha (regra 10.3). Dá para refazer depois; as evidências da autoavaliação são trocadas pelas novas. Sem IA.

**Parte 2, avaliação comportamental (líder):**
1. Na tela reaproveitada de `Evaluation.tsx`, o líder vê só as competências comportamentais do modelo. Para cada uma, escolhe o nível da rubrica que já observou, ou "ainda não observei".
2. O líder escolhe pelo que observou; a autoavaliação é só técnica e não sugere nível comportamental.
3. O resultado vira evidência do tipo `avaliacao_comportamental`.

**Ao concluir as duas partes:**
- `calcular-maturidade` roda as regras de `dominio/maturidade.ts` e grava `maturidade_calculos`. Sem evidência técnica ainda, a parte técnica fica "em formação" (regra 10.5), nunca M1.
- O liderado passa a "Avaliado"; o painel do líder fica ativo (seção 8).
- Para estagiários, o mesmo ciclo abre o rascunho do relatório de estágio do semestre.

## 7. Fluxo de atualização e alimentação de dados

| Gatilho | O que acontece | Quem grava |
|---|---|---|
| Todo dia (`pg_cron`) e botão "sincronizar agora" | `jira-sync` lê os cards alterados, o leitor do bloco extrai as linhas, a IA (tarefa de extração) extrai o tema da dificuldade 4 ou 5, gravam-se `registros_bloco` e evidências | Edge Function |
| Fim de cada sincronização | Recalcula desafios (individual e do time), maturidade e prontidão das pessoas afetadas, e alertas | `dominio/` chamado pela Edge Function |
| Desafio novo ou interesse novo | `trilha` monta ou atualiza até 3 etapas ativas | Edge Function |
| Card com a mesma tecnologia e dificuldade menor, ou prova enviada | Comprovação fecha a etapa, gera evidência forte, supera o desafio | Edge Function |
| A cada semestre | Nova autoavaliação e nova avaliação comportamental; relatório de estágio | Liderado e líder |
| Todo mês | Prévia do resumo executivo para o líder e envio para a diretoria | Edge Function |
| RH aprova nova versão do modelo (pesos, rubrica ou competências mudaram) | Recalcula maturidade e prontidão de quem está naquele cargo e reordena as etapas da trilha pelo peso novo | Edge Function |
| RH envia ou troca um documento | Nova leitura propõe mudanças em missão, valores e cargos; nada muda sem a confirmação do RH | Edge Function |

No site, cada mutação invalida as chaves de cache afetadas (`query-keys.ts`). Não há tempo real: os dados mudam uma vez por dia ou por ação da própria pessoa.

## 8. Lógica visual

### 8.1 Dois estados dos gráficos

- **Estado inativo:** não há nenhuma primeira avaliação concluída no time. Todos os componentes aparecem em cinza claro, sem animação (`isAnimationActive={false}`, sem transições), com dados de forma fixa para mostrar o desenho do gráfico e uma mensagem do que falta.
- **Estado ativo:** existe ao menos uma primeira avaliação concluída. Os componentes recebem as cores institucionais: azul principal `#012873` (série 1) e laranja de destaque `#E09F7D` (série 2).
- Líderes em primeiro acesso sempre veem a interface completa, sem conteúdo colorido até a primeira avaliação ser concluída.
- Por pessoa: um liderado ainda não avaliado aparece em cinza nos gráficos do time mesmo com o painel ativo.

### 8.2 Implementação sem repetição

- `usePainelEstado()` (em `features/painel/hooks.ts`) calcula o estado uma vez, a partir da contagem de primeiras avaliações concluídas do time.
- `shared/graficos/paleta.ts` exporta `paletaGrafico(estado)` com `serie1`, `serie2`, `grade`, `texto`, `animar`. Nenhum gráfico tem cor escrita no próprio arquivo.
- `ChartCard` (título, descrição, estado, mensagem do estado inativo, filhos) é a moldura única de todo gráfico; os gráficos atuais trocam a prop `empty` por `estado`.
- **Tema escuro:** sobre o fundo `#090F24`, o azul `#012873` não tem contraste (identidade-visual.md). Os cartões dos gráficos usam fundo claro, onde as duas cores funcionam; se algum gráfico ficar sobre fundo escuro, a paleta usa os tons derivados `#1B59CD` e `#D87D4B`, decididos num lugar só.

### 8.3 Demais regras

Seguem `docs/identidade-visual.md`: tema espaço, Michroma, Belleza e Poppins, ícones Lucide de traço 1,5, sem emojis, pessoas em ordem alfabética, nenhuma imagem que compare colegas ou mostre perda.

## 9. Modelo de dados (MER)

Base: `docs/modelo-de-dados.md`. Ajustes desta proposta:

| Tabela | Mudança |
|---|---|
| `referencias_publicas` (nova) | `tipo` (`cbo`, `sfia`), `codigo`, `titulo`, `descricao`, `nivel`, `url`; global, como `tecnologias` |
| `empresas` | + `missao`, `valores` |
| `documentos_rh` | + `texto` (extraído), `status_extracao` |
| `cargos` | + `cbo_codigo`, `area_id` |
| `competencias` | Catálogo da empresa (nome, tipo, tecnologia) + `especializacao_id` |
| `categorias`, `especializacoes` (novas) | Hierarquia de cada empresa: categoria (técnica ou comportamental) > especialização > competência. Criadas pela IA ao gerar o modelo ou pelo RH no editor, sempre por `garantir_especializacao()`, que reaproveita nomes iguais sem diferenciar maiúsculas |
| `catalogo_base` (nova) | Catálogo global de partida (40 competências: as 26 técnicas e as comportamentais do banco antigo, agrupadas, mais práticas de engenharia); só leitura, usado como sugestão pela IA e pelo RH |
| `modelo_competencias` (nova) | `modelo_cargo_id`, `competencia_id`, `peso` (1 a 3, `check`), `ordem`, `fontes jsonb` (documento e trecho, código CBO ou SFIA, ou "definida pelo RH"); único por modelo e competência. É o card do editor |
| `rubricas` | + `fonte` |
| `modelos_cargo` | já tem `versao`, `status`, `aprovado_por`; só uma versão `aprovado` ativa por cargo (índice único parcial) |
| `pessoas` | + `usuario_jira`; sem `sexo` nem `data_nascimento` |
| `perguntas_autoavaliacao` (nova) | `modelo_cargo_id`, `competencia_id`, `situacao`, `opcoes jsonb` (texto e nível) |
| `autoavaliacoes`, `avaliacoes_comportamentais` | + `ciclo` (`inicial`, `2026-1`, ...) e `status`; a primeira avaliação é o ciclo `inicial` |

```mermaid
erDiagram
  empresas ||--o{ documentos_rh : envia
  empresas ||--o{ cargos : tem
  referencias_publicas ||--o{ cargos : "CBO"
  cargos ||--o{ modelos_cargo : versoes
  modelos_cargo ||--o{ modelo_competencias : "cards com peso"
  competencias ||--o{ modelo_competencias : ""
  modelos_cargo ||--o{ rubricas : tem
  competencias ||--o{ rubricas : descreve
  modelos_cargo ||--o{ perguntas_autoavaliacao : gera
  empresas ||--o{ times : tem
  times ||--o{ membros_time : tem
  pessoas ||--o{ membros_time : participa
  pessoas ||--o{ perfis : tem
  pessoas ||--o{ autoavaliacoes : responde
  pessoas ||--o{ avaliacoes_comportamentais : recebe
  pessoas ||--o{ evidencias : tem
  competencias ||--o{ evidencias : comprova
  pessoas ||--o{ maturidade_calculos : "nível"
  times ||--o{ cards : quadro
  cards ||--o{ registros_bloco : "bloco lido"
  pessoas ||--o{ barreiras : enfrenta
  pessoas ||--o{ trilhas : segue
  trilhas ||--o{ etapas : tem
```

Migrações, uma por domínio, nesta ordem: `organizacao`, `rh_carreira` (inclui `referencias_publicas`), `avaliacao`, `quadro_evidencias`, `diagnostico_trilha`, `relatorios_talentos`, `visibilidade` (`pode_ver()`, RLS e índices). O esquema antigo convive até a virada; a última migração o remove.

## 10. Requisitos funcionais (ordem de implementação)

Números do PRD entre parênteses quando já existem; os novos usam o prefixo `RI`.

| # | Requisito | Critério de aceite |
|---|---|---|
| RI01 | Assistente do RH e envio de documentos | Progresso salvo; só o perfil `rh` acessa; PDF vira texto em `documentos_rh`; falha mostra mensagem e permite reenviar |
| RI02 | Leitura dos documentos: missão, valores e cargos | Cada item proposto mostra o trecho de origem; nada é gravado sem a confirmação do RH |
| RI03 | Cargos reais com ocupação CBO | CBO escolhida da lista de `referencias_publicas` e editável pelo RH; cargo sem CBO não gera modelo |
| RI04 (RF11) | Gerar modelo de cargo e rubrica | Toda competência tem ao menos uma fonte existente e um peso sugerido de 1 a 3; JSON inválido não é gravado; resultado chega como rascunho |
| RI05 (RF26) | Editor do modelo em cards, com peso | Peso muda no card (1, 2 ou 3) e é salvo; rubrica editável; card removível; competência nova fica marcada "definida pelo RH"; editar um modelo aprovado abre rascunho da próxima versão |
| RI15 | Aprovação e versões | Aprovar cria versão e congela a anterior; só a versão aprovada entra nos cálculos; aprovar recalcula quem está no cargo |
| RI06 | Convite de líderes pelo RH | Líder recebe senha temporária e troca no primeiro acesso |
| RI07 (RF01) | Login e menu por perfis | Menu mostra só as telas dos perfis da pessoa; sessão expirada leva ao login |
| RI08 | Time e conexão com o Jira | "Testar conexão" mostra sucesso ou o erro do Jira |
| RI09 | Cadastro de liderado pelo líder | Só cargos aprovados aparecem; falha no meio desfaz o usuário criado; sem sexo e sem data de nascimento |
| RI10 (RF07, RF08) | Autoavaliação guiada e interesses | Perguntas vêm da rubrica aprovada; respostas viram evidência fraca que nunca sobe nível sozinha |
| RI11 (RF10) | Avaliação comportamental | Líder conclui numa tela; "não observei" não vira nota baixa |
| RI12 (RF12) | Maturidade e prontidão | Testes: dificuldade nunca reduz; sem evidência técnica = "em formação"; prontidão ponderada pelo peso das competências; competência "não observada" fica fora da conta; cada número abre as evidências |
| RI13 (RF22) | Painel do líder com estados inativo e ativo | Sem primeira avaliação concluída tudo é cinza e sem animação; depois, azul e laranja |
| RI14 (RF02) | Função de visibilidade | Um teste permitido e um negado por linha da matriz do PRD |
| RF03 a RF06 | Conector do Jira, leitor do bloco, extrator, evidências | Critérios do PRD |
| RF13 a RF20 | Progressão, desafios, barreiras, trilha, etapa, comprovação | Critérios do PRD |
| RF24, RF25 | Copiloto, relatório de estágio | Critérios do PRD |
| Demais | RF09, RF16, RF17, RF21, RF23, RF27 a RF32 | Depois do núcleo, na ordem do backlog |

## 11. Requisitos não funcionais

| ID | Requisito | Critério |
|---|---|---|
| RNF01 | Abre com e sem cache | Aba normal, anônima, depois de deploy e com sessão expirada |
| RNF02 | Navegação rápida | Troca de página em até 1 s; primeira carga em até 3 s; páginas carregadas sob demanda |
| RNF03 | Erros visíveis | Toda falha mostra mensagem e caminho de volta; `invokeFunction` com tempo limite |
| RNF04 | Segredos | Chaves só nas Edge Functions (`supabase secrets`); nada sensível no site |
| RNF05 | Privacidade | `pode_ver()` em toda leitura; RLS em todas as tabelas; nada de quem não fez login |
| RNF06 | Rastreabilidade | Toda competência de modelo e toda evidência mostram a origem |
| RNF07 | Sem emojis | Filtro na saída da IA, com teste |
| RNF08 | Identidade visual | Estados inativo e ativo da seção 8; contraste aprovado |
| RNF09 | Código | Tipos gerados; regras de domínio puras e testadas; Edge Functions sobre `handler.ts`; nenhum arquivo de tela chama o Supabase direto (só `features/*/api.ts`) |
| RNF10 | Custo de IA | Cada chamada grava `uso_ia`; perguntas da autoavaliação geradas uma vez por modelo |

## 12. Passo a passo de execução

Cada passo termina com testes verdes e o fluxo anterior funcionando.

1. **Base de segurança e ferramentas.** Aplicar `20261205180000_correcao_seguranca.sql` (ensaio com rollback antes); `npx supabase link`; dumps do esquema e dos dados.
2. **Fundação compartilhada.** `_shared/handler.ts`, `cors.ts`, `cliente.ts`, `ia.ts`; `invokeFunction.ts`, `query-keys.ts`, `paleta.ts`, `ChartCard`; mover `components/ui` para `shared/ui`.
3. **Esquema `organizacao` e `rh_carreira`** com `referencias_publicas` no seed; `pode_ver()` inicial; tipos gerados; `AuthContext` com perfis.
4. **Fluxo do RH** (RI01 a RI06 e RI15): leitura dos documentos, `gerar-modelo-cargo`, editor de cards com peso e aprovação por versão.
5. **Fluxo do líder** (RI07 a RI09): primeiro acesso, time, cadastro; painel em estado inativo.
6. **Primeira avaliação** (RI10 a RI13): autoavaliação, comportamental, maturidade; painel ativo; gráficos atuais adaptados.
7. **Alimentação diária** (RF03 a RF06, RF14, RF15): Jira, bloco, evidências, desafios, barreiras.
8. **Trilha e comprovação** (RF13, RF18 a RF20).
9. **Copiloto e relatório de estágio** (RF24, RF25).
10. **Virada:** remover o esquema e o código antigos (`types/mer.ts`, `mockData.ts`, `evaluationTemplates.ts`, serviços antigos) depois de uma busca confirmar que nada os usa.

**Mudança em relação ao backlog do kit:** os modelos de cargo pela IA (RF11 e RF26) saem das partes extras de quinta e entram no núcleo, porque agora são o começo da ingestão. O tempo vem de adiar o currículo (RF09) e os extras de talentos.

## 13. Verificação

- **Domínio:** `npm test` cobre `dominio/` (leitor do bloco, maturidade, prontidão ponderada pelo peso, desafios, comprovação, validação de fontes do modelo).
- **Banco:** `npx supabase db reset` e `npx supabase test db` (pgTAP) no banco local: matriz de visibilidade, agregados com 5 ou mais, card sem nota.
- **Roteiro de ponta a ponta** com o seed, no site local:
  1. RH entra e envia só o documento de missão e valores; a plataforma propõe missão e valores com os trechos de origem; o RH usa a trilha padrão de tecnologia (cargos já com CBO), ajusta e confirma. Repetir com os documentos opcionais para o caso mais documentado.
  2. RH gera o modelo, vê os cards com fontes, muda o peso de uma competência de 2 para 3 e aprova. Depois edita de novo: abre a versão 2 em rascunho, e a versão 1 continua valendo até a aprovação.
  3. Líder entra pelo convite, cria o time, vê o painel todo em cinza e sem animação.
  4. Líder cadastra um liderado; ele aparece como "Aguardando primeira avaliação".
  5. Liderado entra, faz a autoavaliação; líder faz a comportamental.
  6. O painel fica azul e laranja; o liderado aparece com nível técnico "em formação".
  7. "Sincronizar agora" lê um card com bloco; a evidência aparece com link para o card e a maturidade é recalculada.
  8. RH aprova uma nova versão do modelo com outro peso; a prontidão de quem está no cargo é recalculada.
- **Supabase:** `get_issues` sem alertas críticos depois de cada migração.
