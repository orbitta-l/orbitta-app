# Plano de refatoração: do ORBITTA atual ao MVP do kit

- Data: 5 dez. 2026 (sábado)
- Prazo: partes principais até quarta, 9/12; demonstração em 11/12
- Base: levantamento do banco em 5/12 e leitura do código do branch `dev`
- Documentos do kit citados: CLAUDE.md, docs/PRD.md, docs/modelo-de-dados.md, docs/diagnostico.md, docs/backlog.md
- **Como construir cada parte (arquitetura, fluxos, estados visuais, MER e ordem dos requisitos): [plano-implementacao.md](plano-implementacao.md).** Onde os dois divergirem, vale o plano de implementação, que é mais recente: a ingestão começa pelo RH (modelos de cargo no núcleo) e a primeira avaliação é autoavaliação mais avaliação comportamental.

**Situação em 5/12, depois da limpeza do repositório (branch `refatoracao/limpeza`):**

- Feito da etapa 0: kit na raiz (`CLAUDE.md`, `docs/`, `.claude/settings.json`, `.mcp.json`); `AI_RULES.md` e o `PRD.md` antigo removidos; `.env.example` criado e `.env` no `.gitignore`. O `.env` continua no git até a equipe confirmar que a Vercel tem as variáveis `VITE_SUPABASE_*` nas configurações do projeto; depois, `git rm --cached .env`.
- Decisão da equipe em 5/12: todas as telas atuais ficam até serem trocadas pelas novas, uma a uma, na etapa 7. O site continua funcionando como antes enquanto o esquema novo é construído. Saíram só arquivos sem uso (componentes de login antigos, `compareService.ts` vazio e dois testes de exemplo).
- Na Home, ficam no painel novo a Matriz de Competências (`MaturityQuadrantChart`) e o Desempenho por Competência (`CompetencyBarsChart`).
- Feito da etapa 2 (diagnóstico): o login que travava ou demorava ao voltar ao site e a troca de tela lenta vinham do `AuthContext`, não do banco (as consultas levam de 5 a 18 ms). O aviso `onAuthStateChange` esperava chamadas ao Supabase enquanto a biblioteca segurava uma trava; o perfil era buscado várias vezes; o painel do líder era baixado de novo a cada troca de página. Corrigido no `AuthContext`, no `authService` e no `Login`, com carregamento por página no `App.tsx` (arquivo principal de 1,3 MB para 482 KB).
- Feito da etapa 1, em parte: a migração `supabase/migrations/20261205180000_correcao_seguranca.sql` está escrita, mas ainda não foi aplicada no banco.
- Falta da etapa 0: Supabase CLI, dumps do banco e a troca da possível senha que estava no `AI_RULES.md`.

**Virada do site, em 23/12:** a interface antiga saiu de `dev` e `main` (telas, `mockData.ts`, `evaluationTemplates.ts`, `types/mer.ts`, serviços antigos e as fontes de `create-liderado` e `delete-liderado`) e está preservada no branch `release-1.0`, criado do commit `9508d22`. As tabelas e funções antigas do banco ficam enquanto a `release-1.0` for usada; por isso a migração final da etapa 8 continua pendente. As notas antigas não migram: maturidade só sobe com evidência que tem origem e link.

## 1. Onde estamos e para onde vamos

| Tema | Projeto atual | Projeto do kit |
|---|---|---|
| Arquitetura | Site React (Vite) na Vercel falando direto com o Supabase; 2 Edge Functions (criar e apagar liderado); sem backend próprio | Um backend que filtra os dados, chama a IA e lê o Jira; o site só fala com ele e com o Supabase |
| Banco | 12 tabelas sem versionamento (nenhuma migração), centradas em avaliação manual com nota de 1 a 4 | Cerca de 40 tabelas por migrações versionadas, centradas em evidência, desafio e trilha |
| Segurança | Falhas críticas: senhas legíveis, painel e avaliação abertos sem login, liderado vira ADMIN, 8 tabelas sem RLS | Uma função de visibilidade para tudo, RLS como segunda proteção, testes de permitido e negado |
| Perfis | Um papel por pessoa (`LIDER`, `LIDERADO`, `ADMIN`) | Vários perfis por pessoa (liderado, líder, RH, diretoria) |
| Maturidade | Média das notas manuais, quadrante técnico x comportamental | Calculada só com evidências, pela rubrica; dificuldade nunca reduz |
| Dados no site | `AuthContext` de 551 linhas guarda login, dados e navegação; catálogo de competências copiado no código (`mockData.ts`); TanStack Query instalado e sem uso | Dados por domínio, cacheados, tipados a partir do banco |
| IA e Jira | Não existem | Módulo único de IA (Gemini gratuito) e conector diário do Jira |
| Visual | Paleta parecida com a do kit, fontes padrão, abas Gênero e Faixa etária, gráfico de quadrante | Tema espaço, Michroma, Belleza e Poppins, ícones Lucide de traço 1,5, sem gênero e idade |
| Testes | Vitest configurado, mas não inicia ("Timeout starting forks runner") | Testes primeiro em cada RF |
| Desempenho | Um único arquivo JavaScript de 1,3 MB; o painel do líder é baixado de novo a cada troca de página | Troca de página em até 1 s, primeira carga em até 3 s |

## 2. Decisões que ajustam o kit

Propostas para a equipe confirmar no sábado. As que mudarem o kit viram um registro em `docs/adr/`.

1. **O backend são as Edge Functions do Supabase, não o Render.** O projeto já usa Edge Functions. Elas guardam as chaves (Gemini, Jira, `service_role`) fora do site, e o `pg_cron` do próprio Supabase roda a leitura diária do quadro. Não há serviço novo para criar, pagar ou manter até a batalha. Atualizar a arquitetura em `solucao.md`.
2. **A função de visibilidade fica no banco.** Uma função SQL única, `pode_ver(...)`, aplica a matriz do PRD (seção 3) e é usada por todas as políticas RLS e views. As Edge Functions leem dados de pessoas com o token de quem pediu, nunca com a `service_role`. Assim a tela e a IA recebem exatamente o que a pessoa pode ver. Os testes de permitido e negado ficam em pgTAP (`supabase test db`).
3. **O esquema novo convive com o antigo até quarta.** Os nomes não colidem (`usuario` e `pessoas`, `competencia` e `competencias`), então o site atual continua no ar enquanto as telas mudam. As tabelas antigas saem numa migração no fim de quarta.
4. **Os dados são recriados por seed.** Os dados atuais são de teste. Guardamos um dump do banco antigo fora do git e recriamos tudo com o seed da seção 7 do PRD. O catálogo atual (36 competências, cargos e pesos) é aproveitado no seed.
5. **Migrações são testadas antes no Supabase local.** Usamos o Docker e o `npx supabase`. O banco remoto só recebe migrações que já passaram por `supabase db reset` e `supabase test db`. Só a Frente A escreve migrações; a Frente B pede o que precisa.
6. **As regras ficam em TypeScript puro.** Leitor do bloco, desafios, maturidade e comprovação ficam em `supabase/functions/_shared/dominio/`, sem dependências externas. O Vitest testa esse código e as Edge Functions o importam.
7. **Os perfis vêm de uma tabela.** A tabela `perfis` substitui o campo `role`; o menu e as rotas passam a usar a lista de perfis da pessoa (RF01).

## 3. Passo a passo

Cada etapa diz quem faz, quando e quando está pronta. A ordem segue o [backlog](backlog.md).

### Etapa 0. Preparar o repositório (sábado, 1 h, juntas)

1. Criar o branch `docs/kit-orbitta` a partir de `dev`. Copiar `CLAUDE.md`, `docs/` e `.claude/settings.json` do `repo-kit/`; o `.mcp.json` já está na raiz.
2. Ajustar o kit às decisões da seção 2:
   - `ferramentas.md`: o MCP do Supabase agora tem escrita;
   - `solucao.md`: o backend são as Edge Functions;
   - criar um ADR para cada decisão.
3. Segredos:
   - acrescentar `.env`, `.claude/settings.local.json` e `supabase/.temp` ao `.gitignore`;
   - tirar o `.env` do git com `git rm --cached .env`;
   - apagar a linha 4 do `AI_RULES.md`, que parece uma senha (está no git desde 20/11/2025), e trocar essa senha onde ela for usada.
4. Decidir o destino de `AI_RULES.md` e do `PRD.md` antigo da raiz: mover para `docs/legado/` ou apagar. O `CLAUDE.md` e o `docs/PRD.md` passam a valer.
5. Ligar a Supabase CLI:
   ```
   npx supabase login
   npx supabase link --project-ref pclufojvsrghgbqehtje
   ```
6. Fazer os dumps:
   - esquema: `npx supabase db dump -f supabase/legado/esquema.sql` (vai para o git);
   - dados: `npx supabase db dump --data-only -f ../orbitta-dados-legado.sql`, fora do repositório, porque tem e-mails e senhas.

*Pronto quando* o kit estiver em `dev`, os dois dumps existirem e `npx supabase start` subir o banco local.

### Etapa 1. Correção de emergência no banco atual (sábado, Frente A, 2 a 3 h)

O site está no ar com e-mails reais. Esta etapa fecha as falhas sem esperar o esquema novo.

1. **Começar o histórico de migrações.**
   - Criar `supabase/migrations/20261205000000_legado.sql` a partir do dump do esquema.
   - Marcar essa migração como já aplicada no remoto: `npx supabase migration repair --status applied 20261205000000`.
2. **Escrever a migração `20261205010000_correcao_seguranca.sql`:**
   - apagar a coluna `usuario.senha_hash`;
   - ligar o RLS nas 8 tabelas: leitura para usuários logados nos catálogos (`cargo`, `categoria`, `especializacao`, `competencia`, `template_competencia`) e nenhum acesso pelo navegador a `auth_user_map`, `resultado_categoria` e `usuario_audit_duplicate_attempts`;
   - `get_leader_dashboard_data`: recusar se `auth.uid()` não for o líder pedido e trocar `to_jsonb(u)` por uma lista explícita de colunas;
   - `save_evaluation_transaction`: conferir que quem chama é o líder do liderado e fixar o `search_path`;
   - `clear_first_login_flag`: usar `auth.uid()` em vez do parâmetro;
   - views: recriar as 5 com `security_invoker = true` ou apagar as que o código não usa (nenhuma é usada);
   - `usuario`: tirar o `UPDATE` da tabela inteira e liberar só as colunas editáveis pelo próprio usuário, sem `role`; apagar a regra que deixa o usuário apagar o próprio perfil;
   - tirar de `anon` a permissão de executar as funções e de acessar as tabelas;
   - apagar `api.save_evaluation`, `get_leader_id_by_auth_uid` e `auth_user_map`, que não são usados.
3. **Corrigir a Edge Function `create-liderado`:**
   - tirar a consulta a `auth.users` e usar o erro do próprio `createUser` para e-mail repetido;
   - parar de gravar o corpo do pedido nos logs;
   - gerar a senha temporária com `crypto.getRandomValues`.
4. **No painel do Supabase:** ligar a proteção contra senhas vazadas. As 3 pessoas cuja senha estava legível precisam trocá-la.
5. **No código:** tirar `senha_hash` de `src/types/mer.ts` e do `AuthContext`.

*Pronto quando:*
- `get_issues` do Supabase não mostrar nenhum alerta crítico;
- testes sem login e como liderado forem negados no painel, na avaliação, nas views e na mudança de papel;
- login de líder e de liderado, cadastro de liderado e nova avaliação continuarem funcionando no site.

### Etapa 2. Diagnóstico do site (sábado e domingo, Frente B)

Seguir [diagnostico.md](diagnostico.md). A leitura do código já aponta hipóteses para testar primeiro:

| Hipótese | Onde | Sintoma que explica |
|---|---|---|
| O callback de `onAuthStateChange` espera (`await`) outras chamadas ao Supabase, o que pode travar a biblioteca quando há sessão salva | `src/context/AuthContext.tsx` (função `fetchProfileAndData` chamada dentro do listener) | "Só abre sem cache": com sessão no `localStorage` a tela fica carregando |
| Perfil buscado duas vezes na abertura (`getInitialSession` e o listener) | `AuthContext.tsx` | Primeira carga lenta |
| O efeito que busca os dados do time depende de `location.pathname` e baixa o painel inteiro (280 notas) a cada troca de página | `AuthContext.tsx`, `useEffect` com `fetchTeamData` | Navegação lenta |
| Um único arquivo JavaScript de 1,3 MB, sem divisão por página | `src/App.tsx` (rotas sem `lazy`) | Primeira carga lenta |
| 8 pedidos à API derrubados por tempo limite em 24 h | Logs do PostgREST | Erros de conexão |

Antes de tudo, fazer o Vitest iniciar: trocar o `pool` para `threads` no `vitest.config.ts` ou aumentar o tempo de início. O desenvolvimento guiado por testes depende disso.

*Pronto quando* as metas do RNF01 e do RNF02 forem atingidas, com antes e depois medidos.

### Etapa 3. Decisões da equipe (sábado à noite, juntas, 30 min)

1. Confirmar as decisões da seção 2.
2. Responder às decisões pendentes do PRD (seção 10) e atualizar a matriz de visibilidade.
3. Criar o quadro de demonstração no Jira e um token de leitura.
4. Comprar crédito na Claude Console, de US$ 20 a 30, e definir um limite de gasto.
5. Guardar as chaves com `npx supabase secrets set`, nunca no `.env` do site.

### Etapa 4. Esquema novo (domingo, Frente A)

Uma migração por domínio, nesta ordem, cada uma testada no banco local:

1. `organizacao`:
   - tabelas `empresas`, `areas`, `times`, `pessoas`, `perfis`, `membros_time`;
   - funções auxiliares `pessoa_atual()`, `empresa_atual()`, `tenho_perfil()`, `sou_lider_de()`.
2. `quadro_evidencias`: `cards`, `registros_bloco`, `tecnologias`, `registro_tecnologias`, `ajudas`, `sincronizacoes`, `evidencias`.
3. `carreira`: `competencias`, `cargos`, `modelos_cargo`, `rubricas`, `documentos_rh`, `autoavaliacoes`, `interesses`, `curriculos`, `avaliacoes_comportamentais`, `maturidade_calculos`, `pedidos_revisao`.
4. `diagnostico_trilha`:
   - tabelas `barreiras`, `necessidades`, `alertas`, `fornecedores`, `conteudos`, `trilhas`, `etapas`, `comprovacoes`;
   - gatilho que limita a 3 etapas ativas por pessoa.
5. `relatorios_talentos`:
   - tabelas `relatorios`, `visualizacoes_figurinha`, `consentimentos`, `base_talentos`, `uso_ia`;
   - view `card_habilidades` com `security_invoker`.
6. `visibilidade`:
   - função `pode_ver`;
   - políticas RLS de todas as tabelas;
   - índices mínimos do [modelo de dados](modelo-de-dados.md).

Depois das migrações:

- **Testes pgTAP** em `supabase/tests/`: um caso permitido e um negado para cada linha da matriz. Mais os testes das regras que protegem pessoas: agregados só com 5 ou mais, e o card nunca mostra nota nem dificuldade.
- **Seed:** `supabase/seed.sql` com os dados da seção 7 do PRD. Os logins de demonstração são criados por um script com a API de administração. O seed traz o catálogo atual e um modelo de cargo aprovado (estagiário para júnior) com rubricas.
- **Tipos:** `npx supabase gen types typescript --local > src/lib/database.types.ts`.

*Pronto quando* `supabase db reset` e `supabase test db` passarem sem erro, e `npx supabase db push` levar as migrações para o remoto.

### Etapa 5. Base do site (domingo, Frente B)

1. Dividir o `AuthContext`:
   - ele fica só com sessão, pessoa e perfis;
   - os dados passam para hooks do TanStack Query por domínio (`src/features/<dominio>/`), tipados com `database.types.ts`.
2. Rotas:
   - carregamento por página (`lazy`);
   - menu pelos perfis da pessoa (RF01);
   - sessão expirada leva ao login;
   - uma tela de erro com caminho de volta, nunca tela em branco (RNF03).
3. Tirar o `mockData.ts` como fonte de dados: o catálogo vem do banco.
4. Identidade visual:
   - tokens de cor do kit em `index.css` e `tailwind.config.ts`;
   - fontes com `font-display: swap`;
   - um componente de ícone com traço 1,5;
   - tema escuro;
   - nenhum emoji: busca no código.
5. Módulo único de IA em `supabase/functions/_shared/ia.ts`:
   - modelos do Gemini (extração e julgamento);
   - registro em `uso_ia`;
   - filtro que remove emojis;
   - tempo limite e nova tentativa.
   Fica pronto até segunda de manhã, porque o extrator (RF05) depende dele.

*Pronto quando:*
- login, menu por perfil e telas vazias funcionarem contra o esquema novo;
- o build sair dividido por página;
- o teste de emojis (RNF07) passar.

### Etapa 6. Núcleo do MVP (segunda a quarta)

| RF | Onde fica | Frente | Dia |
|---|---|---|---|
| RF04 Leitor do bloco | `_shared/dominio/bloco.ts`, com 10 exemplos ou mais no Vitest | A | seg |
| RF03 Conector do Jira | Edge Function `jira-sync`, rodada pelo `pg_cron` 1 vez por dia e pelo botão "sincronizar agora" | A | seg |
| RF05 Extrator | Chamado pelo `jira-sync` através de `ia.ts` (extração) | A | seg |
| RF06 Evidências | Gravadas pelo `jira-sync`; tela com link para a origem | A | seg |
| RF15 Barreiras | Consulta agregada por categoria e tempo travado | B | seg |
| RF22 Painel do líder | Página nova no lugar da Home | B | seg |
| RF14 Desafios | `_shared/dominio/barreiras.ts`, rodado no fim de cada sincronização | A | ter |
| RF12 Maturidade e prontidão | `_shared/dominio/maturidade.ts`, gravado em `maturidade_calculos` | A | ter |
| RF18 e RF19 Trilha e etapa | Edge Function `trilha` (IA e busca na web só com o tema); telas do liderado | B | ter |
| RF20 Comprovação | `_shared/dominio/comprovacao.ts`; mini projeto e certificado conferidos pela IA | A | qua |
| RF13 Progressão | Página nova no lugar do `DashboardLiderado`, sem número | A | qua |
| RF24 Copiloto | Edge Function `copiloto`, com o token do líder e cache de prompt | B | qua |
| RF25 Relatório de estágio | Edge Function `relatorio`; tela de revisão do líder | B | qua |

Cada RF segue o ciclo do CLAUDE.md: testes dos critérios de aceite primeiro, vermelhos, depois a implementação.

### Etapa 7. Destino das telas atuais

| Tela ou componente atual | Destino |
|---|---|
| `Landing`, `Login`, `SetNewPassword`, `Settings` | Ficam, com os tokens visuais novos |
| `Home` (painel do líder) | Vira o painel do time (RF22). Ficam a Matriz de Competências e o Desempenho por Competência, alimentados pelas evidências em vez das notas manuais. Sai a pizza por gênero e idade |
| `Team` | Fica a lista do time. O cadastro perde sexo e data de nascimento e grava em `pessoas` e `membros_time` |
| `MemberDetail` | Vira o detalhe do liderado: evidências com origem, desafios, barreiras e trilha |
| `DashboardLiderado` | Vira a progressão sem número (RF13) e a trilha |
| `Evaluation` e `EvaluationList` | A avaliação técnica manual sai (regra 7). O formulário é reaproveitado na avaliação comportamental semestral (RF10, quinta) |
| `Compare` | Vira a comparação por competência sem ordem de melhor para pior (RF23, quinta) |
| `MaturityQuadrantChart` (Matriz de Competências), `CompetencyBarsChart` (Desempenho por Competência) | Ficam; passam a usar os dados do esquema novo e as cores de identidade-visual.md |
| `DistributionPieChart`, `RecentEvaluationsSection` | A rever: a pizza perde as abas Gênero e Faixa etária; avaliações recentes depende do destino da avaliação manual |
| `KnowledgeGapsSection` | Vira a origem de cada gap no painel |

### Etapa 8. Virada e limpeza (quarta à noite, juntas)

1. Seguir os passos 1 a 7 do roteiro da demonstração (PRD, seção 8) com os dados do seed.
2. Apagar o que ficou para trás, depois de uma busca no código confirmar que nada mais usa:
   - uma migração final apaga as tabelas, funções e views antigas;
   - saem `mockData.ts`, `evaluationTemplates.ts`, `scripts/syncTemplates.ts`, `types/mer.ts` e a Edge Function `delete-liderado` antiga.
3. Rodar `get_issues` do Supabase e o `/security-review`.

*Pronto quando* o roteiro do núcleo funcionar do começo ao fim e o banco não tiver alertas críticos.

### Etapa 9. Quinta, 10/12

Seguir a seção "Quinta" do [backlog](backlog.md):

1. corrigir o que falhou no roteiro;
2. partes extras na ordem definida;
3. ensaiar 3 vezes e gravar o vídeo;
4. juntar `dev` em `main`.

## 4. Riscos e cortes

- **Etapa 1 atrasa a Frente A.** São 2 a 3 h no sábado. Vale a pena porque o site está no ar com dados pessoais expostos.
- **Prazo apertado na terça e na quarta.** Se o núcleo atrasar, cortar nesta ordem:
  1. relatório de estágio vira um rascunho fixo, sem IA;
  2. comprovação por mini projeto ou certificado sai (fica só a comprovação por card);
  3. a busca na web sai (a trilha usa só o catálogo do RH).
- **Dependências externas:** quadro do Jira, token de leitura e a chave do Gemini precisam existir até domingo. Sem eles, segunda para.
- **Conflito entre frentes:** só a Frente A cria migrações. Os tipos são gerados de novo a cada migração aplicada.
