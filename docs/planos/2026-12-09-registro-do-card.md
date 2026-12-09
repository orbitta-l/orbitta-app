# Plano: registro do card no ORBITTA (ADR 0014)

Frente A, branch `frente-a/registro-card`. Especificação: PRD seção 4, RF03, RF04 e [ADR 0014](../adr/0014-registro-do-card-no-orbitta.md).

## Decisões da sessão

- Escopo completo do pedido, inclusive o contador opcional do líder.
- Seed: script para o SQL Editor em `docs/equipe/demonstracao/`, no padrão dos outros; o CSV do Jira perde os blocos.
- Ajuda: evidência tipo `ajuda`, comportamental, ligada à competência de colaboração do modelo de quem ajudou (quando existe), com link para o card; não entra em tecnologia.
- Colegas para a pergunta de ajuda: função `colegas_do_time()` no banco (só id e nome de quem é do mesmo time), porque o RLS de `pessoas` não deixa o liderado ler colegas.
- Saem também `bloco_encontrado` e `prioridade` de `registros_card` e `blocos_validos` de `sincronizacoes`, para nenhum código depender do bloco.
- Trilhas: a comprovação por card (RF20) passa a considerar só cards concluídos.

## Tarefas (teste vermelho antes de cada uma)

1. Documentos: ADR 0014, CONTEXT.md, PRD, solucao.md, guia do ambiente de demonstração.
2. Regras puras em `supabase/functions/_shared/dominio/registro.ts`: status do card a partir do Jira, quem pode registrar, linha do registro sem texto bruto, período da barreira, evidências do registro (card e ajuda), tempo travado, mensagem final. Testes em `registro.test.ts`.
3. Migração `supabase/migrations/20261209180000_registro_do_card.sql` e teste SQL em `supabase/tests/registro_card.sql` (RLS e registro único).
4. Backend: `_shared/registro.ts` (desafios do time e evidências, comuns à sincronização e ao registro), Edge Function `registrar-card`, `sincronizar-jira` sem leitura da descrição, `jira.ts` com os campos novos, `trilha.ts` lendo `registros_card`; remover `dominio/bloco.ts`, `dominio/adf.ts` e os testes do leitor.
5. Frontend: `features/cards` (api, hooks, página Meus cards, fluxo guiado), rota e item de menu; painel e ficha do líder sem as seções do bloco, com tempo travado e o contador "cards concluídos sem registro"; início do liderado aponta para Meus cards.
6. Demonstração: CSV sem blocos e com status; `registros-card-sql-editor.sql` com os registros prontos.
7. Verificação: testes, tipos, build e busca por "bloco" no código.
