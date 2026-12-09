# Plano: trilha personalizada da Joana (com vídeos) e Início do liderado com gráficos

> Ao aprovar: copiar este plano para `docs/plano-trilha-joana-e-painel.md` e apagar a cópia de fora (memória "só a pasta do projeto"). Branch a partir de `dev`: `frente-liderado/trilha-joana-e-painel`.

## Contexto

A demonstração é em 11/12. Hoje a trilha gera um único link de documentação genérica por etapa. A Joana, por exemplo, travou em "permissões por rota" e recebeu "Introduction to Node.js". O Início do liderado tem uma estrela de pontos fixos sem significado.

A usuária pediu:
- montar já, com agentes, uma trilha excelente e pronta para a Joana, sem depender do Gemini na hora;
- colocar vídeos;
- deixar o painel com gráficos;
- a trilha continua individual; a estrela fica só como decoração.

**Retrato da Joana Souza** (Dev I, time Alpha, líder Carlos Ferreira, dados fictícios):
- desafio aberto em Node.js: dificuldade 4 em "permissões por rota" (SCRUM-32, RBAC);
- SCRUM-28 (SMTP, dificuldade 4) teve barreira externa (cliente ou fornecedor), então não é falta de conhecimento e **fica fora da trilha de propósito**. É um bom ponto para a apresentação;
- na autoavaliação, marcou o nível mais baixo em **Autenticação** e em **APIs REST**;
- nos cards, já usou bcrypt (SCRUM-27, 3), OpenAPI (SCRUM-41, 3) e Jest (SCRUM-34, 3);
- hoje tem 1 etapa ativa (Node.js, com o link genérico);
- todos os registros estão com a mesma data (seed de 8/12).

## Parte A: trilha da Joana, pronta para a apresentação

### A1. Migração `supabase/migrations/20261209230000_materiais_da_etapa.sql`
- `conteudos.tipo` aceita também `exercicio`.
- `etapas.motivo text`: "por que esta etapa", em uma frase ligada aos dados da pessoa.
- Tabela nova `etapa_conteudos`:
  - colunas: `id`, `empresa_id`, `etapa_id` (FK com cascade), `conteudo_id` (FK), `passo` (`entender`/`praticar`/`aplicar`), `ordem smallint`, `foco text` (o trecho certo para esta pessoa), `inicio_seg int` (vídeo começa no ponto certo);
  - índice por `etapa_id`;
  - RLS de leitura igual à de `etapas` (`pode_ver(pessoa da etapa, 'trilha')`);
  - escrita revogada de `anon` e `authenticated`.
- Teste SQL `supabase/tests/etapa_conteudos.sql`: a Joana lê os materiais dela; um liderado de outro time não lê; `authenticated` não escreve. Roda em `begin ... rollback`, no padrão de `supabase/tests/registro_card.sql`.

### A2. Seed `docs/equipe/trilha-joana.sql` (dados fictícios, pode rodar de novo sem duplicar)
- Insere os conteúdos abaixo em `conteudos`, com o `empresa_id` da Joana.
- **Etapa 1, Desafio: Node.js.** Atualiza a etapa existente:
  - objetivo: "Proteger rotas do Express por papel do usuário, com testes";
  - motivo: "Você marcou dificuldade 4 no card de permissões por rota (SCRUM-32)".
- **Etapa 2, JWT.** Etapa nova, origem `necessidade`, prioridade 2:
  - objetivo: "Login seguro em Node.js: senha com bcrypt e token JWT com expiração";
  - motivo: "Você marcou Autenticação como ponto de partida e já usou bcrypt no SCRUM-27".
- **Etapa 3, OpenAPI.** Etapa nova, origem `necessidade`, prioridade 2:
  - objetivo: "Documentar a API do time com OpenAPI: status codes certos e autenticação bearer";
  - motivo: "Você marcou APIs REST como ponto de partida e já mexeu com OpenAPI no SCRUM-41".
- **Textos dos 4 passos de cada etapa:** são os rascunhos dos agentes, em português e sem emojis. Ajustes:
  - "bloco ORBITTA" vira "registre em Meus cards com dificuldade até 3; a etapa fecha sozinha" (ADR 0014);
  - na etapa 1, "praticar" e "aplicar" usam Jest, que ela já conhece, e "aplicar" cita o card de permissões por rota.
- **`etapa_conteudos`** conforme a tabela abaixo.
- **Datas para os gráficos:** espalha as datas dos 6 registros e das evidências de card dela de meados de setembro a 8/12.
  - SCRUM-32 (4) e SCRUM-28 (4) ficam com até 30 dias de diferença, para o desafio continuar válido;
  - depois vêm SCRUM-27 (3), SCRUM-34 (3), SCRUM-41 (3) e SCRUM-40 (2);
  - assim, Node.js aparece caindo de 4 para 3.
- Roda pela usuária no editor SQL, ou por mim com `execute_sql` (com confirmação). Termina com um `select` de conferência.

| Etapa | Passo | Tipo | Material (conferido pelos agentes) | Idioma | Foco |
|---|---|---|---|---|---|
| Node.js | entender | vídeo | Victor Lima, "Curso de Node.js - Controlando acesso #60" (`DbKwNEBwZwI`), 12 min | pt-BR | middleware que checa o papel antes da rota |
| Node.js | entender | vídeo | Dave Gray, "How to Authorize User Roles and Permissions" (`fUWkVxCv4IQ`), início em 10:28 | en | verifyJWT com papéis e verifyRoles |
| Node.js | entender | documentação | Express, "Writing middleware" (expressjs.com/en/guide/writing-middleware.html) | en | seção "Configurable middleware" |
| Node.js | entender | documentação | OWASP Authorization Cheat Sheet | en | "Deny by Default", "Validate the Permissions on Every Request" |
| Node.js | praticar | exercício | TopicTrick, "Testing Node.js APIs with Jest & Supertest" | en | "Testing Protected Routes" (401, 403, 200) |
| Node.js | praticar | documentação | Supertest README (github.com/ladjs/supertest) | en | ".expect(status)" |
| JWT | entender | vídeo | Desvendando o Código, "Autenticação JWT no Node.js: Login, bcrypt e Rotas Protegidas" (`4TLSlavzy84`) | pt-BR | projeto completo: bcrypt, login e middleware |
| JWT | entender | artigo | DevClub, "Hash de senha com bcrypt no Node" | pt-BR | custo, hashSync, bcrypt.compare |
| JWT | entender | documentação | OWASP Password Storage Cheat Sheet | en | seção "bcrypt" |
| JWT | entender | documentação | jwt.io, "Introduction to JSON Web Tokens" | en | estrutura; o payload não é segredo |
| JWT | praticar | artigo | DevClub, "Autenticação com JWT no Express" | pt-BR | rota de login, middleware Bearer, expiração |
| JWT | praticar | exercício | jwt.io (depurador) | en | decodificar o próprio token e ver a assinatura falhar |
| OpenAPI | entender | vídeo | Julio de Lima, "O que é SWAGGER: A Documentação da API Rest" (`cOhguRdlr5A`) | pt-BR | o que é e por que documentar |
| OpenAPI | entender | vídeo | LuizTools, "Documentação de APIs com Swagger" (`JgO8zY8cKVY`) | pt-BR | Swagger com Node.js e Express |
| OpenAPI | entender | documentação | OpenAPI Initiative, "Structure of an OpenAPI Description" | en | openapi, info, paths, components |
| OpenAPI | entender | documentação | MDN, "Códigos de status de respostas HTTP" | pt-BR | 400, 401, 403, 404 |
| OpenAPI | praticar | exercício | Swagger Editor (editor.swagger.io) | en | spec de `usuarios` com bearer |
| OpenAPI | praticar | documentação | Swagger, "Bearer Authentication" | en | "Describing Bearer Authentication" |
| OpenAPI | praticar | artigo | swagger-ui-express README | en | servir o YAML em `/api-docs` |

As durações dos vídeos são estimativas, porque o YouTube não deixou ler. **Conferir abrindo cada vídeo uma vez antes da apresentação.**

### A3. Tela da etapa (liderado e líder)
- `src/features/trilha/api.ts`:
  - acrescentar `motivo` e `etapa_conteudos(passo, ordem, foco, inicio_seg, conteudos(titulo, fornecedor, url, tipo, duracao_min))` ao select de `carregarTrilha`;
  - novo tipo `MaterialDoPasso`.
- `src/features/trilha/youtube.ts` (puro), com `youtube.test.ts` escrito antes:
  - `idDoYoutube(url)` aceita `watch?v=`, `youtu.be/` e `embed/`, e devolve null para o resto;
  - `urlDoPlayer(id, inicio)` monta `https://www.youtube-nocookie.com/embed/{id}?start=...`.
- `src/features/trilha/components/VideoDoPasso.tsx`:
  - antes do clique, mostra a capa (`i.ytimg.com/vi/{id}/hqdefault.jpg`) com um botão "Assistir" (ícone Lucide `Play`, traço fino); só no clique carrega o iframe nocookie;
  - título, canal, duração e foco aparecem em texto, nunca sobre a imagem;
  - funciona por teclado e tem `title` no iframe.
- `CartaoEtapa.tsx`:
  - mostra "Por que esta etapa" (o `motivo`);
  - os 4 passos viram botões que mostram o texto e os materiais de cada passo; abre no passo atual e dá para ver os outros;
  - materiais do passo: vídeos primeiro (com `VideoDoPasso`), depois documentação, artigo e exercício, com ícones Lucide por tipo (`BookOpen`, `FileText`, `Dumbbell`), fornecedor, duração, foco e link externo;
  - sem `etapa_conteudos`, continua o link único de hoje, então as outras pessoas não quebram.
- O líder vê o mesmo cartão sem ações (`TrilhaDoLiderado.tsx` já reusa `CartaoEtapa`).

## Parte B: Início do liderado com gráficos (decisões de 9/12)
- `carregarMinhaEstrela` ([painel/api.ts:210](../src/features/painel/api.ts)): incluir a categoria das competências (`SELECAO_COMPETENCIA`) e as etapas (`tecnologia, status, comprovada_em`). Nada de maturidade (regra 11).
- `src/features/painel/graficosDoLiderado.ts`, com o teste escrito antes:
  - `ritmoPorMes`: evidências do trabalho por mês (sem autoavaliação) e etapas comprovadas por mês;
  - `dificuldadePorTecnologia`: tecnologias com 2 ou mais registros, em ordem de data, com a chave e o link do card;
  - `brilhoPorCategoria`: evidências por categoria, com as competências e os links.
- `InicioLiderado.tsx`:
  - cabeçalho com `CabecalhoEspacial`, a estrela pequena e decorativa (mover para `components/EstrelaDecorativa.tsx`) e 3 números de conquista;
  - filtro de período (`LinhaDeFiltros` + `FiltroSegmentado`: 3, 6 ou 12 meses);
  - **"Ritmo de conquistas"**: linha com 2 séries;
  - **"Dificuldade caindo"**: tecnologia escolhida com `FiltroSelecao`, eixo de 1 a 5 com rótulos em texto, referência tracejada em 3 ("daqui para baixo, um card comprova a etapa") e dica com o card;
  - **"Onde você brilha"**: `BarrasHorizontais` + `CartaoDoGrafico`; ao clicar, lista as evidências com `LinhaEvidencia`;
  - mantém "Primeira missão" e "Próximas rotas"; "Seus cards" passa a mostrar os 5 últimos.
- Seguir a seção de gráficos de `docs/identidade-visual.md` e a skill dataviz:
  - `paletaGrafico`;
  - no máximo 2 séries;
  - dica e tabela;
  - cobre nunca em texto.
- Atualizar a tabela de formas de gráfico desse documento.

## Depois da demonstração (fora deste plano)
- Gerar etapas assim para todo mundo: catálogo ampliado, IA escolhendo pelo tema (só o tema e a lista) e "quem pode ajudar". No time Alpha hoje ninguém tem conquista em uma tecnologia, então isso não apareceria para a Joana.
- Trilha compartilhada (RF21).
- Comprovação por certificado.
- Busca na web.
- Registrar a decisão no ADR 0016.

## Verificação
1. Vitest vermelho e depois verde (`youtube.test.ts`, `graficosDoLiderado.test.ts`): `cd "C:/Users/talit/Documents/orbitta-app" && npx vitest run --pool=forks --no-file-parallelism`, sem falhas novas.
2. `npx tsc --noEmit -p tsconfig.app.json` e eslint nos arquivos tocados.
3. Migração A1 aplicada (com confirmação). `etapa_conteudos.sql` em `begin ... rollback`, com todas as linhas `ok = true`. Seed A2 aplicado e o `select` de conferência mostra 3 etapas e 19 materiais da Joana.
4. `npm run dev`, entrando como Joana:
   - **Trilha:** 3 etapas, cada uma com "Por que esta etapa". O vídeo em português toca dentro da página e o do Dave Gray começa em 10:28. Os passos mostram os materiais certos.
   - **Ficha da Joana como líder (Carlos):** o mesmo cartão, sem ações.
   - **Início:** os 3 gráficos têm dados. Em "Dificuldade caindo", Node.js vai de 4 a 3. Dica e tabela funcionam.
5. Outro liderado, sem materiais, continua vendo a etapa com o link antigo.
