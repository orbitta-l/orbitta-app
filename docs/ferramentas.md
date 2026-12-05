# Skills e ferramentas

As skills dão o método; os documentos deste repositório dão o conteúdo. Quando uma skill propuser algo diferente do [CLAUDE.md](../CLAUDE.md), do [PRD](PRD.md) ou de [identidade-visual.md](identidade-visual.md) (cores, fontes, ícones, tema, emojis, regras do produto), siga o documento do repositório.

## Qual usar em cada tarefa

| Tarefa | Use | Como |
|---|---|---|
| Implementar um RF do PRD | Superpowers: `writing-plans`, `test-driven-development`, `verification-before-completion` | O RF já é a especificação: vá direto ao plano, escreva os testes dos critérios de aceite, veja-os vermelhos, implemente e mostre os testes verdes |
| Funcionalidade sem RF no PRD | Superpowers: `brainstorming` | Antes de qualquer código; no fim, acrescente o RF ao PRD |
| Erro, lentidão, "só abre sem cache" | Superpowers: `systematic-debugging` + Chrome DevTools MCP | Siga [diagnostico.md](diagnostico.md); meça com trace de desempenho, rede e console antes e depois de cada correção |
| Banco, consulta, índice, RLS, migração | Supabase: `supabase-postgres-best-practices` e `supabase` + Supabase MCP | Siga [modelo-de-dados.md](modelo-de-dados.md); use o MCP para ler esquema, políticas e planos de consulta; mudanças só por arquivo em `supabase/migrations/` |
| Tela ou componente novo | `frontend-design`, depois Impeccable: `/impeccable shape` | Plano visual a partir de [identidade-visual.md](identidade-visual.md) e do tema espaço; só então o código |
| Tela pronta | `/impeccable critique` e `/impeccable audit` | Corrija os achados P0 e P1 antes de juntar em `dev`; feche com `/impeccable polish` |
| Carga ou renderização lenta de uma tela | `/impeccable optimize` + Chrome DevTools MCP | Compare com a linha de base do diagnóstico |
| Textos da interface e estados vazios | `/impeccable clarify` e `/impeccable onboard` | Termos do [CONTEXT.md](CONTEXT.md); metáfora do espaço dentro dos limites de identidade-visual.md |
| Login, chaves, RLS, dados pessoais | `/security-review` | Antes de juntar em `dev` |
| Fim de tarefa | Superpowers: `requesting-code-review` e `finishing-a-development-branch` | Revisão contra o RF e o CLAUDE.md; o branch volta para `dev` |
| Duas frentes na mesma máquina | Superpowers: `using-git-worktrees` | Sempre a partir de `dev` |

## Limites até a demonstração

- **Leveza vence efeito.** `/impeccable overdrive` (shaders, física, efeitos de rolagem) fica fora até 11/12; `/impeccable animate` segue a regra de leveza de identidade-visual.md.
- **Contexto do Impeccable.** `PRODUCT.md` resume o PRD e aponta para ele; `DESIGN.md` é gerado com `/impeccable document` depois que os tokens visuais existirem no código e traz a linha "Em conflito, vale docs/identidade-visual.md".
- **`/impeccable live`** grava direto no código: use só no seu branch e revise o diff.
- **Supabase MCP** tem escrita e fica preso ao projeto do ORBITTA. Use-o para ler esquema, políticas, logs e planos de consulta; toda mudança de banco é aprovada por quem conduz a sessão. Migração passa pela Supabase CLI e por arquivo versionado, nunca por SQL solto pelo MCP.
- **Chrome DevTools MCP** abre o ambiente local ou de pré-visualização, com dados de demonstração.
- **Chamadas de ferramenta** são aprovadas uma a uma por quem conduz a sessão.

## Fontes

- ANTHROPIC. **frontend-design**. GitHub, 2026. Disponível em: <https://github.com/anthropics/skills/tree/main/skills/frontend-design>. Acesso em: 5 dez. 2026.
- BAKAUS, Paul. **Impeccable**. GitHub, 2026. Disponível em: <https://github.com/pbakaus/impeccable>. Acesso em: 5 dez. 2026.
- BAKAUS, Paul. **Impeccable docs**. 2026. Disponível em: <https://impeccable.style/docs>. Acesso em: 5 dez. 2026.
- CHROME DEVTOOLS. **chrome-devtools-mcp**. GitHub, 2026. Disponível em: <https://github.com/ChromeDevTools/chrome-devtools-mcp>. Acesso em: 5 dez. 2026.
- OBRA. **Superpowers**. GitHub, 2026. Disponível em: <https://github.com/obra/superpowers>. Acesso em: 5 dez. 2026.
- SUPABASE. **Agent skills**. GitHub, 2026. Disponível em: <https://github.com/supabase/agent-skills>. Acesso em: 5 dez. 2026.
- SUPABASE. **Model context protocol (MCP)**. 2026. Disponível em: <https://supabase.com/docs/guides/getting-started/mcp>. Acesso em: 5 dez. 2026.
