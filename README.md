# ORBITTA

Plataforma que transforma o trabalho real do quadro ágil (Jira) em desenvolvimento do liderado. O liderado escreve um bloco curto na descrição do card; o sistema extrai evidências, detecta barreiras e monta trilhas que só fecham quando comprovadas no trabalho. O líder técnico recebe um painel e um copiloto, sem carga extra.

O projeto está em refatoração para o MVP da demonstração de 11/12/2026. O modelo antigo, de avaliação manual por notas, foi retirado do código e está preservado no branch `release-1.0`.

## Documentos

| Documento | Para quê |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Regras do produto e do trabalho, lidas pelo Claude Code em toda sessão |
| [docs/PRD.md](docs/PRD.md) | Requisitos, critérios de aceite, matriz de visibilidade e roteiro da demonstração |
| [docs/plano-refatoracao.md](docs/plano-refatoracao.md) | Passo a passo do projeto atual até o MVP |
| [docs/backlog.md](docs/backlog.md) | Tarefas por dia e por frente |
| [docs/modelo-de-dados.md](docs/modelo-de-dados.md) | Modelo de dados alvo e plano de migração |
| [docs/diagnostico.md](docs/diagnostico.md) | Roteiro para cache, lentidão e erros de conexão |
| [docs/identidade-visual.md](docs/identidade-visual.md) | Tema espaço, cores, fontes, ícones e gráficos |
| [docs/plano-implementacao.md](docs/plano-implementacao.md) | Arquitetura, fluxos, estados visuais, MER e ordem dos requisitos |
| [docs/equipe/ativar-fluxos-rh-lider.md](docs/equipe/ativar-fluxos-rh-lider.md) | Como ativar no Supabase os fluxos do RH, do líder e do cadastro |
| [docs/equipe/como-usar-o-kit.md](docs/equipe/como-usar-o-kit.md) | Instalação de skills e servidores MCP, uma vez por pessoa |

## Como rodar

Requisitos: Node 20 ou mais novo.

```
npm install
cp .env.example .env    # preencha com a URL e a chave publishable do Supabase
npm run dev             # http://localhost:8020
npm test
```

## Tecnologias

React, TypeScript e Vite; Tailwind CSS e shadcn/ui; TanStack Query; Supabase (Auth, Postgres, Edge Functions); API do Gemini (plano gratuito; ADR 0007) pelas Edge Functions; hospedagem do site na Vercel.
