# Plano do copiloto do líder (RF24)

- Situação: planejado em 8/12/2026, ainda não implementado.
- Base: [PRD](PRD.md) (RF24 e roteiro da demonstração, passo 6), [modelo de dados](modelo-de-dados.md), módulo único de IA (`supabase/functions/_shared/ia.ts`).

## Contexto

O copiloto é o passo 6 do roteiro da demonstração de 11/12 ("quem pode ajudar em testes?" com resposta e links) e a única parte do núcleo ainda sem código. Aceite do PRD: responde só com evidências do próprio time; cada afirmação tem link da origem; pessoa de outro time recebe "sem acesso"; a conversa não é guardada; o uso vai para `uso_ia`.

**Decisão 1, arquitetura: pipeline próprio, sem LangChain, LangGraph nem RAG vetorial.** Os dados são poucos e estruturados (um time, cerca de 40 cards, evidências com link); a "recuperação" é SQL com o token do líder, que já aplica a função de visibilidade (`pode_ver`). LangChain duplicaria o módulo único `_shared/ia.ts` (registro em `uso_ia`, filtro de emojis, tempo limite); LangGraph pede estado de conversa, que o PRD proíbe guardar. Registrar como ADR 0012.

**Decisão 2, fornecedor: modelo aberto no Groq, com o Gemini de reserva.** O Gemini gratuito está limitado demais para o copiloto. Ollama local foi descartado para a demonstração (a Edge Function na nuvem não alcança o notebook; sem GPU fica lento). Registrar como ADR 0013, que substitui a parte "só Gemini" do [ADR 0007](adr/0007-so-gemini-e-dados-ficticios.md); os dados continuam todos fictícios e a Anthropic continua fora.

## Parte 1: segundo fornecedor no módulo único de IA

Adaptador "compatível com OpenAI" (chat completions), configurado só por variáveis de ambiente. Serve para o Groq agora e para OpenRouter ou Ollama (`/v1`) depois, sem mudar código.

| Variável (secret) | Valor para a demonstração |
|---|---|
| `IA_ABERTO_NOME` | `groq` (vai para `uso_ia.modelo` como `groq/<modelo>`) |
| `IA_ABERTO_BASE_URL` | `https://api.groq.com/openai/v1` |
| `IA_ABERTO_CHAVE` | chave do Groq (quem configura roda `npx supabase secrets set`; a chave nunca vai para o chat nem para o Git) |
| `IA_ABERTO_MODELO_EXTRACAO` / `IA_ABERTO_MODELO_JULGAMENTO` | `openai/gpt-oss-20b` / `openai/gpt-oss-120b` |
| `IA_ABERTO_FUNCIONALIDADES` | `copiloto` (lista separada por vírgula; o resto segue no Gemini) |

- `supabase/functions/_shared/ia/compativel-formato.ts` (novo, puro, sem Deno, para o Vitest testar):
  - `configAberto(ler)`: lê as variáveis; devolve null se faltar endereço, chave ou modelo; sem modelo de extração, usa o de julgamento.
  - `ordemDosFornecedores(funcionalidade, ler)`: `["aberto", "gemini"]` quando a funcionalidade está na lista e o aberto está configurado; senão `["gemini"]`.
  - `corpoCompativel(pedido, modelo, simples)`: `messages` (system + user), `max_completion_tokens`, `response_format` com `json_schema` (`strict: false`), `reasoning_effort` (`low` para extração ou raciocínio baixo, `medium` no resto). Na forma simples: `json_object`, esquema no texto do sistema, sem raciocínio.
  - `lerRespostaCompativel(json, modeloPedido)`: texto de `choices[0].message.content`; tokens de `usage`; `finish_reason` `length` vira `limite_tokens` e `content_filter` vira `recusa`; custo 0.
- `supabase/functions/_shared/ia/compativel.ts` (novo): `criarCompativel(config)`, com as mesmas tentativas do `ia/gemini.ts` (400 tenta a forma simples uma vez; 429, 5xx e rede esperam e tentam de novo, até 3; 401 e 403 dão mensagem de chave inválida) e `exigirTempo` de `_shared/prazo.ts`.
- `supabase/functions/_shared/ia.ts`: `gerarJsonComModelo` tenta os fornecedores na ordem e passa para o próximo só em limite ou indisponibilidade (429, 502, 503, tempo esgotado); recusa (422) e resposta incompleta não trocam de fornecedor. `uso_ia` registra quem respondeu. `modeloPrevisto(tarefa, funcionalidade?)` passa a considerar a funcionalidade.
- `ia/tipos.ts` não muda: o contrato `Fornecedor` já serve.
- Testes, vermelhos primeiro: `ia/compativel.test.ts` (corpo com json_schema; forma simples; leitura de tokens; `finish_reason`; ordem com e sem variáveis; funcionalidade fora da lista).

## Parte 2: Edge Function `copiloto`, em 3 passos

```
pergunta (+ até 3 trocas anteriores, mandadas pelo site, só em memória)
  1. rotear    gerarJson, tarefa "extracao" -> { intencao, tema, pessoa_citada }
               intencao: quem_sabe | situacao_de | desafios | barreiras | trilhas | fora_do_escopo
               pessoa citada fora do time do líder -> "Você não tem acesso aos dados dessa pessoa." (sem 2a chamada)
               fora_do_escopo -> resposta fixa com exemplos de perguntas (sem 2a chamada)
  2. buscar    consultas com o cliente do usuário (RLS + pode_ver), só do time do líder
               monta fontes F1..Fn: pessoa, tecnologia ou competência, tipo, força, nível, descrição, url_origem
               filtra pelo tema (normalizar + normalizarTecnologia + competências ligadas), no máximo ~40 fontes
  3. responder gerarJson, tarefa "julgamento" -> { afirmacoes: [{ texto, fontes: ["F3","F7"] }], sem_dados }
               validação em código: afirmação sem fonte existente é descartada; ids viram links
```

Regras do prompt de sistema: responder só com as fontes dadas; nunca inventar pessoa ou fato; citar ao menos uma fonte por afirmação; barreira é obstáculo de fora do time, não falta de conhecimento; dificuldade não é ponto fraco (regra 6); ordem alfabética ao listar pessoas; sem ranking entre colegas; sem emojis (o `ia.ts` já filtra).

Nada é gravado além do registro em `uso_ia` (funcionalidade "copiloto"), que o `ia.ts` já faz.

**Contexto enxuto (o Groq gratuito limita 8.000 tokens por minuto):** roteamento com mensagem curta; no máximo cerca de 40 fontes de uma linha; `maxTokens` do copiloto em 2.000; histórico de no máximo 3 trocas.

## Arquivos

**Backend**
- `supabase/functions/_shared/dominio/copiloto.ts` (novo, puro): tipos `Intencao` e `Fonte`; `esquemaRoteamento` e `esquemaResposta`; `montarFontes(evidencias, registros, desafios, etapas)`; `filtrarPorTema(fontes, tema, catalogo)`; `pessoaDoTime(nomeCitado, membros)`; `validarResposta(bruto, fontes)`.
- `supabase/functions/_shared/dominio/copiloto.test.ts` (novo, vermelho primeiro): afirmação sem fonte é descartada; fonte inexistente é descartada; pessoa fora do time recebe "sem acesso"; o tema "testes" encontra Jest e Cypress pelo catálogo; barreira nunca vira "precisa aprender".
- `supabase/functions/copiloto/index.ts` (novo): `servir("copiloto", { perfis: ["lider"] }, ...)`; acha o time do líder (`times.lider_id`); passos 1 a 3; devolve `{ intencao, afirmacoes: [{ texto, links: [{ rotulo, url, pessoa_id }] }], sem_dados }`.
- Reaproveitar: `servir` e `texto` (`_shared/handler.ts`); `gerarJson` (`_shared/ia.ts`); `normalizar` (`_shared/dominio/texto.ts`); `normalizarTecnologia` e `competenciasDaTecnologia` (`_shared/dominio/tecnologias.ts`); `ErroHttp` e `erroDoBanco` (`_shared/erros.ts`).

**Site**
- `src/features/copiloto/api.ts` e `hooks.ts` (novos): `perguntar(pergunta, historico)` por `invokeFunction` (`src/shared/lib/invokeFunction.ts`); `usePerguntar` com `useMutation`.
- `src/features/copiloto/pages/Copiloto.tsx` (novo): `CabecalhoPagina` (tema espaço); perguntas sugeridas ("Quem pode ajudar em testes?", "Quais desafios o time tem agora?", "Onde o time está travado por barreiras?"); conversa só no estado do React; cada afirmação com links (card no Jira com `ExternalLink`, ficha `/lider/time/:pessoaId`); aviso fixo "A conversa não é guardada."; estados de carregando (`CarregandoOrbita`) e de erro.
- `src/App.tsx`: rota `/lider/copiloto` (lazy, `PaginaDoPerfil perfil="lider"`).
- `src/components/Sidebar.tsx`: item "Copiloto" no menu do líder (ícone Lucide de linha, por exemplo `Satellite`).
- Painel do líder: atalho "Perguntar ao copiloto" (opcional, se sobrar tempo).

**Documentos**
- `docs/adr/0012-copiloto-sem-framework.md`: pipeline próprio; quando reavaliar (texto não estruturado, como documentos do RH ou currículo, pede pgvector sobre `documentos_rh.texto`).
- `docs/adr/0013-modelo-aberto-no-groq.md`: Groq com modelos abertos para o copiloto, Gemini de reserva; adaptador compatível com OpenAI; Ollama possível pelo mesmo adaptador; limites gratuitos do Groq (30 pedidos por minuto, 1.000 por dia e 8.000 tokens por minuto; segundo fontes de terceiros, 100 por dia a partir de 14/12; conferir em console.groq.com/docs/rate-limits).
- `CLAUDE.md` (regra "Módulo único de IA") e `docs/ferramentas.md`, onde citarem "único fornecedor": "Gemini gratuito e modelos abertos no Groq, sempre pelo `ia.ts`".
- `docs/plano-implementacao.md`: seção "Copiloto (RF24)" com a tabela parte e onde está.

## Fora do escopo agora

Chamada de ferramentas pelo próprio modelo (agente), RAG vetorial, memória entre sessões, copiloto para RH ou liderado.

## Verificação

1. Testes novos (`copiloto.test.ts` e `compativel.test.ts`) vermelhos antes e verdes depois; a suíte inteira sem falhas novas.
2. `npx --yes deno@2 check --node-modules-dir=none --no-lock copiloto/index.ts` e as funções que usam IA (`gerar-modelo-cargo`, `ler-documentos-rh`, `sincronizar-jira`, `modelos-carreira`), a partir de `supabase/functions`; `npx tsc --noEmit -p tsconfig.app.json`; eslint nos arquivos novos.
3. Configurar os secrets `IA_ABERTO_*`. Deploy de `copiloto` e das funções que importam `ia.ts`: `npx supabase functions deploy <fn> --project-ref pclufojvsrghgbqehtje --use-api --yes`.
4. Sem os secrets do Groq, o copiloto responde pelo Gemini (confere a reserva); com eles, `uso_ia.modelo` mostra `groq/openai/gpt-oss-...`.
5. Roteiro com o ambiente fictício (Helena, líder; Bruno e Diego com desafio em Jest):
   - "Quem pode ajudar em testes?" traz nomes com links para os cards;
   - pergunta sobre pessoa de outro time recebe "sem acesso";
   - "qual a previsão do tempo?" recebe a resposta fixa com exemplos;
   - `select funcionalidade, modelo, tokens_entrada from uso_ia where funcionalidade = 'copiloto' order by criado_em desc limit 3` mostra o registro, sem conteúdo.
