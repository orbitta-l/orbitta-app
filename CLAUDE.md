# ORBITTA

Plataforma que transforma o trabalho real do quadro ágil (Jira) em desenvolvimento do liderado: o liderado escreve um bloco curto na descrição do card, o sistema extrai **evidências**, detecta **desafios** (dificuldades que se repetem) e **barreiras** (obstáculos de fora do time), monta **trilhas** que só fecham quando comprovadas, e dá ao líder técnico um painel e um copiloto, sem carga extra para ele.

## Situação (5 dez. 2026)

- Demonstração na batalha de pitches em **11/12/2026**, com **dados fictícios**. As partes principais do MVP ficam prontas até **quarta, 9/12** ([docs/backlog.md](docs/backlog.md)); o resto do fluxo entra depois, se houver tempo.
- O banco no Supabase segue um MER antigo, diferente de [docs/modelo-de-dados.md](docs/modelo-de-dados.md); a refatoração está planejada lá.
- Problemas conhecidos: o site só abre sem cache, a navegação entre páginas é lenta e há erros no backend e nas conexões. Antes de corrigir qualquer um deles, siga [docs/diagnostico.md](docs/diagnostico.md).

## Regras do produto

Valem em todo código, tela, consulta e prompt:

- **Filtro de visibilidade.** Toda leitura de dados para tela, relatório ou IA passa por uma única função de visibilidade, que aplica a matriz do [PRD](docs/PRD.md#matriz-de-visibilidade).
- **Evidência.** Maturidade e prontidão só sobem com evidência que tem origem e link. A nota de dificuldade alimenta desafios e trilhas e nunca baixa um nível.
- **Agregados.** O que a diretoria vê é agregado por grupos de 5 pessoas ou mais; grupos menores somam à área.
- **Conquistas.** O card de habilidades e a figurinha mostram só conquistas.
- **Minimização.** Do quadro, guarde só o que foi extraído do bloco e o link do card. Do copiloto, guarde só o registro de uso.
- **Módulo único de IA.** Toda chamada à IA passa por `supabase/functions/_shared/ia.ts`, com a tarefa `extracao` (texto livre) ou `julgamento` (o resto). O único fornecedor é o plano gratuito do Gemini; a Anthropic não é usada em nada. Todos os dados do MVP são fictícios, inclusive nas integrações, por isso não há trava de dados pessoais; nenhum dado real de pessoa entra no sistema enquanto isso valer ([ADR 0007](docs/adr/0007-so-gemini-e-dados-ficticios.md)). Cada chamada grava um registro em `uso_ia` (modelo, tokens, custo), sem conteúdo. A busca de conteúdos envia só o tema.
- **Sem emojis.** Interface, notificações, relatórios, respostas da IA, commits e documentos usam só texto e ícones de linha em SVG.
- **Tema espaço.** Os liderados orbitam o líder técnico, e cada liderado é uma estrela em formação que só ganha brilho com conquistas. Toda tela segue essa metáfora, dentro das regras acima.
- **Identidade visual.** Cores, fontes (Michroma, Belleza, Poppins), ícones de linha minimalistas (Lucide, traço fino), metáfora e gráficos seguem [docs/identidade-visual.md](docs/identidade-visual.md).
- **Linguagem.** Use os termos de [docs/CONTEXT.md](docs/CONTEXT.md) no código, no banco e na interface: liderado, líder técnico, bloco ORBITTA, evidência, desafio, barreira, trilha, etapa. Barreira é obstáculo de fora do time e desafio é dificuldade que se repete ([ADR 0011](docs/adr/0011-barreira-e-obstaculo-externo.md)); no banco, até a migração pós-demonstração, a tabela `barreiras` guarda os desafios e a coluna `impedimento` guarda as barreiras.

## Como trabalhar

- **Branches:** o desenvolvimento parte de `dev`. Crie um branch por tarefa a partir de `dev` (por exemplo, `frente-a/rf04-leitor`) e junte de volta em `dev`; `main` não recebe commits diretos. O branch `release-1.0` guarda a versão antiga (interface de avaliação manual, tabela `usuario`) e não recebe código novo; `dev` e `main` têm só a interface nova. As tabelas, funções SQL e Edge Functions antigas (`create-liderado`, `delete-liderado`) continuam publicadas no Supabase porque a `release-1.0` depende delas.
- **Skills:** antes de cada tarefa, escolha a skill e a ferramenta pela tabela de [docs/ferramentas.md](docs/ferramentas.md). As skills dão o método; os documentos deste repositório decidem cores, fontes, ícones, tema e regras do produto.
- As regras acima nascem como testes: escreva o teste, veja-o **vermelho**, depois faça passar.
- Toda mudança de banco vira migração versionada em `supabase/migrations/`.
- `GEMINI_API_KEY` e a chave `service_role` do Supabase ficam só no backend, em variáveis de ambiente.
- Quando um requisito não estiver decidido no PRD (seção "Decisões pendentes"), pergunte à equipe e siga com o restante.

## Documentos

- [docs/PRD.md](docs/PRD.md): requisitos, critérios de aceite, matriz de visibilidade, formato do bloco e roteiro da demonstração. Leia ao implementar ou mudar qualquer funcionalidade.
- [docs/modelo-de-dados.md](docs/modelo-de-dados.md): MER alvo, RLS, índices e plano de migração. Leia ao tocar no banco, em consultas ou em políticas.
- [docs/diagnostico.md](docs/diagnostico.md): roteiro de investigação. Leia ao lidar com lentidão, cache, erros de conexão ou erros do backend.
- [docs/backlog.md](docs/backlog.md): tarefas por dia e por frente. Leia ao escolher o próximo trabalho.
- [docs/identidade-visual.md](docs/identidade-visual.md): tema espaço e seus limites, ícones, cores, combinações de contraste, fontes e regras de gráficos. Leia ao criar ou mudar telas, componentes, ícones, textos de interface, gráficos ou PDFs.
- [docs/ferramentas.md](docs/ferramentas.md): qual skill ou servidor MCP usar em cada tarefa (implementar RF, depurar, banco, telas, revisão) e seus limites. Leia no início de cada tarefa.
- [docs/solucao.md](docs/solucao.md): regras de negócio numeradas e arquitetura. Leia quando o PRD citar "regra N".
- [docs/plano-implementacao.md](docs/plano-implementacao.md): arquitetura e pastas, fluxos (RH, primeiro acesso, cadastro, primeira avaliação, alimentação de dados), estados visuais dos gráficos, MER e ordem dos requisitos. Leia antes de criar uma funcionalidade ou pasta nova.
- [docs/plano-refatoracao.md](docs/plano-refatoracao.md): passo a passo do projeto atual até o MVP, com o destino de cada tela. Leia antes de mexer em código antigo.
- [docs/adr/](docs/adr/): decisões registradas e seus porquês. Leia antes de propor mudar uma delas.
