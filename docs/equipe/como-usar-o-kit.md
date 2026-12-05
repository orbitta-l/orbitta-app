# Como usar este kit no repositório do ORBITTA

Este arquivo é para a equipe, não para o agente. Não precisa ir para o repositório.

## 1. Colocar os arquivos (5 minutos)

1. A partir do `dev`, crie um branch: `git checkout dev`, `git pull` e `git checkout -b docs/kit-orbitta`.
2. Copie `CLAUDE.md` para a raiz do repositório. Se já existir um `CLAUDE.md`, peça ao Claude Code: "Junte o CLAUDE.md atual com o do kit, mantendo as regras do kit e os comandos do atual."
3. Copie também `.claude/settings.json` e `.mcp.json` para a raiz (são pastas e arquivos ocultos; no Windows, ative "Itens ocultos" no Explorador). Se o repositório já tiver um `.claude/settings.json`, peça ao Claude Code para juntar os dois.
4. Copie a pasta `docs/` para a raiz. Se já existir uma pasta `docs/` com arquivos de mesmo nome, copie para `docs/orbitta/` e peça ao Claude Code para corrigir os links do `CLAUDE.md`.
5. Confira se o `.gitignore` tem `.env` e `.claude/settings.local.json`; acrescente se faltar.
6. Faça o commit e junte em `dev` antes de começar as frentes.

O Claude Code lê o `CLAUDE.md` sozinho em toda sessão. Os outros documentos ele abre quando a tarefa pede.

## 2. Instalar skills e ferramentas (uma vez por pessoa, cerca de 10 minutos)

O `.claude/settings.json` liga os plugins para o projeto, mas cada pessoa instala uma vez na sua cópia. Num terminal comum, na raiz do repositório:

```
claude plugin marketplace add pbakaus/impeccable
claude plugin marketplace add supabase/agent-skills
claude plugin install superpowers@claude-plugins-official --scope project
claude plugin install frontend-design@claude-plugins-official --scope project
claude plugin install impeccable@impeccable --scope project
claude plugin install supabase@supabase-agent-skills --scope project
claude plugin install postgres-best-practices@supabase-agent-skills --scope project
```

Se algum nome falhar, abra `/plugin`, aba Discover, e instale pelo menu.

**Supabase MCP (só leitura, preso ao projeto):**
1. Pegue o "Project ref" no painel do Supabase (Project Settings) e grave numa variável: no PowerShell, `setx SUPABASE_PROJECT_REF "seu-ref"`, depois feche e abra o terminal.
2. Rode `claude` num terminal comum (não na extensão do VS Code), digite `/mcp`, escolha "supabase" e "Authenticate". O login é pelo navegador; não precisa criar token.
3. Na primeira vez, o Claude Code pergunta se aprova os servidores do `.mcp.json`: aprove "supabase" e "chrome-devtools".
4. Se o servidor recusar o grupo `debugging`, apague-o da URL no `.mcp.json`.

**Chrome DevTools MCP:** precisa do Chrome e do Node instalados. No Windows sem WSL, se não iniciar, troque no `.mcp.json` `"command": "npx"` por `"command": "cmd"` e ponha `"/c", "npx"` no começo de `args`.

**Impeccable, uma vez por projeto:**
- Numa sessão, rode `/impeccable init` e responda: "O produto está descrito em docs/PRD.md e a identidade visual em docs/identidade-visual.md; resuma deles, sem contradizer." Ele cria o `PRODUCT.md`.
- Desligue a telemetria: `npx impeccable telemetry off` (o `settings.json` também define `DO_NOT_TRACK=1`).
- Depois que os tokens visuais existirem no código (domingo), rode `/impeccable document` para gerar o `DESIGN.md` e acrescente a linha "Em conflito, vale docs/identidade-visual.md".
- O gancho de verificação automática (`/impeccable hooks on`) é opcional; ligue depois de ler o que ele faz.

**Conferir:** pergunte ao Claude Code "Quais skills e servidores MCP você tem disponíveis?". A resposta deve citar Superpowers, frontend-design, Impeccable, as duas skills do Supabase e os servidores supabase e chrome-devtools.

## 3. Antes de começar

- **Segredos:** chaves do Supabase, do Jira e da Anthropic ficam no `.env` (fora do git). Não cole chaves no chat.
- **Acesso ao banco para o diagnóstico:** use a Supabase CLI ligada ao projeto ou uma conexão só de leitura.
- **Branches:** todo trabalho parte de `dev` e volta para `dev`, um branch por tarefa (por exemplo, `frente-a/rf04-leitor`). O `main` fica para a versão estável da demonstração.
- **Duas frentes ao mesmo tempo:** cada pessoa no seu branch; para rodar duas sessões na mesma máquina, use `git worktree add -b frente-b ../orbitta-b dev`.
- **Plano Pro:** sessões curtas rendem mais. Use `/clear` ao trocar de tarefa e o modo de planejamento (Shift+Tab) antes de mudanças grandes.

## 4. Pedidos ao Claude Code, em ordem

Copie e cole. Cada pedido é uma sessão.

**Frente B, sábado: diagnóstico**
> Siga os passos 1 e 2 de docs/diagnostico.md, com a skill systematic-debugging e o Chrome DevTools MCP para medir. Nesta sessão, só leia o código e meça; não corrija nada ainda. No fim, mostre o mapa do sistema e a linha de base.

> Siga o passo 3 de docs/diagnostico.md. Teste cada hipótese, mostre a evidência e só depois proponha a correção.

**Frente A, sábado: banco**
> Siga os passos 1 e 2 de docs/modelo-de-dados.md. Leia o esquema atual pelo Supabase MCP (só leitura), sem alterar nada, e escreva docs/mer-atual.md com a tabela de diferenças. Aponte também o que a skill supabase-postgres-best-practices indicaria sobre índices e RLS.

**Juntas: decisões**
Respondam às "Decisões pendentes" do PRD (seção 10) e peçam:
> Atualize a seção 10 do docs/PRD.md com estas decisões: [respostas]. Ajuste a matriz de visibilidade.

**Domingo em diante: uma tarefa do backlog por sessão**
> Implemente o RF04 do docs/PRD.md, com as skills indicadas em docs/ferramentas.md. Comece com um plano, escreva primeiro os testes dos critérios de aceite, veja-os falhar, depois implemente. No fim, rode os testes e mostre o resultado.

Troque RF04 pela tarefa do dia em docs/backlog.md.

**Ao terminar cada tarefa**
> Revise as mudanças deste branch contra os critérios de aceite do RF e as regras do CLAUDE.md. Aponte o que falta.

Se a tarefa mudou telas, rode também `/impeccable critique` e `/impeccable audit` e corrija os achados P0 e P1. Se mexeu em login, chaves ou RLS, rode `/security-review`.

**Quinta: ensaio**
> Siga o roteiro da demonstração (PRD, seção 8) com os dados do seed e liste tudo que falhar ou demorar mais de 1 segundo.
