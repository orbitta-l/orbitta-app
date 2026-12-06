# Ativar os fluxos do RH, do primeiro acesso do líder e do cadastro de liderado

Para a equipe. Os três fluxos (seções 3, 4 e 5 do [plano de implementação](../plano-implementacao.md)) estão no código e precisam de quatro passos no Supabase para funcionar no site. Nenhum deles mexe nas tabelas antigas que o site usa hoje.

## 1. Migrações do esquema novo (feito em 5/12/2026)

Aplicadas no banco, com as mesmas versões dos arquivos:

1. `supabase/migrations/20261205222815_organizacao.sql`
2. `supabase/migrations/20261205222902_rh_carreira.sql`
3. `supabase/migrations/20261205222933_referencias_publicas.sql`

Elas só criaram objetos novos (tabelas, funções, regras de acesso e o bucket `documentos-rh`).

A `20261205180000_correcao_seguranca.sql` (que altera as tabelas antigas) **não** foi aplicada. Como ela é mais antiga que as três do histórico, um `npx supabase db push` comum a recusa e pede `--include-all`; não use essa opção antes de a equipe revisar essa migração.

## 2. Publicar as Edge Functions

```
npx supabase functions deploy convidar-lider criar-liderado remover-liderado testar-jira ler-documentos-rh gerar-modelo-cargo --project-ref pclufojvsrghgbqehtje
```

## 3. Cadastrar os segredos

A IA do MVP usa o plano gratuito do Gemini ([ADR 0006](../adr/0006-ia-gratuita-no-mvp.md)):

1. Em https://aistudio.google.com, entre com uma conta Google, abra "Get API key" e crie a chave. Não ative faturamento no projeto: com faturamento, o uso deixa de ser gratuito.
2. Cadastre a chave nos segredos das funções. Pelo painel do Supabase: Edge Functions, Secrets, nome `GEMINI_API_KEY`. Ou pelo terminal:

```
npx supabase secrets set GEMINI_API_KEY=... --project-ref pclufojvsrghgbqehtje
npx supabase secrets set JIRA_BASE_URL=https://SUA-EMPRESA.atlassian.net JIRA_EMAIL=... JIRA_API_TOKEN=... --project-ref pclufojvsrghgbqehtje
```

- No plano gratuito, o Google usa o conteúdo enviado para melhorar os produtos dele. Na demonstração, use só documentos fictícios ou sem nomes, salários e informações internas (a tela não mostra esse aviso).
- Para trocar de modelo sem novo deploy: segredos `GEMINI_MODELO_JULGAMENTO` (padrão `gemini-3.8-flash`) e `GEMINI_MODELO_EXTRACAO` (padrão `gemini-3.5-flash-lite`).
- Para usar o Claude no lugar (pago): `IA_FORNECEDOR=anthropic` e `ANTHROPIC_API_KEY`.
- Sem chave de IA, o RH continua conseguindo preencher a conferência e montar os modelos à mão; só a leitura dos documentos e a geração do modelo pela IA ficam indisponíveis, com aviso na tela.
- Sem os segredos do Jira, o líder cria o time do mesmo jeito; o teste de conexão avisa que falta configurar.

## 4. Criar a empresa e a conta do RH

1. No painel do Supabase, em Authentication, Users, crie o usuário do RH (e-mail e senha).
2. No SQL Editor, ligue esse usuário a uma empresa nova:

```sql
select public.configurar_empresa('Nome da empresa', 'rh@empresa.com');
```

A função só roda pelo SQL Editor (ninguém do site consegue chamá-la).

## Roteiro para conferir

1. **RH:** entra, cai em `/rh`, envia o PDF de missão e valores (`docs/equipe/documentos-ficticios/01-...`), lê os documentos na conferência, confirma missão e valores, clica em "Usar trilha padrão de tecnologia" (os cargos já vêm com CBO), ajusta e confirma. Em Cargos e modelos, gera o modelo com IA (ou monta à mão), muda o peso de um card, preenche a rubrica e aprova. Depois convida um líder e anota a senha temporária. Para testar uma empresa mais documentada, envie também os PDFs da pasta `opcionais`.
2. **Líder:** entra com a senha temporária, troca a senha, cria o time, vê o painel completo em cinza e sem animação, e cadastra um liderado num cargo com modelo aprovado.
3. **Liderado:** entra com a senha temporária, troca a senha e vê a tela de início (a autoavaliação chega no próximo fluxo).

Quem só existe no esquema antigo (tabela `usuario`) continua entrando nas telas antigas, como hoje.

## Testes

- Regras de domínio e rota inicial: `npx vitest run`.
- Regras de acesso do banco (42 casos), num banco local, nunca no de produção:

```
docker exec -i <container_do_banco_local> psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/acesso_fluxos_rh_lider.sql
```
