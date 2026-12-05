# Diagnóstico: cache, lentidão e erros de conexão

Sintomas relatados pela equipe: o site só abre sem cache; a navegação entre páginas demora muito; há erros no backend e nas conexões. Este roteiro troca palpite por **medição**: primeiro a linha de base, depois uma causa por vez, sempre medindo de novo.

## Passo 1. Mapa do sistema

Escreva `docs/estado-atual.md` com: stack do frontend e do backend, como o frontend fala com o Supabase (cliente direto, backend próprio ou os dois), onde o cliente do Supabase é criado, roteamento, gerenciamento de sessão, cache (service worker, PWA, cabeçalhos HTTP, estado salvo no `localStorage`), hospedagem de cada parte e variáveis de ambiente usadas (só os nomes).

*Pronto quando* cada item tiver o arquivo e a linha de onde veio.

## Passo 2. Linha de base

Meça antes de mudar qualquer coisa e registre em `docs/estado-atual.md`:

| Medida | Como |
|---|---|
| Primeira carga, aba anônima | DevTools, aba Network: tempo até a página utilizável |
| Primeira carga, aba normal com cache | O mesmo; anote erros do console |
| Troca entre as 5 páginas principais | Tempo de cada uma e número de requisições disparadas |
| Requisições mais lentas | As 10 mais lentas, com URL, status e tempo |
| Consultas mais lentas no banco | Relatório de desempenho de consultas do Supabase ou `pg_stat_statements` |
| Erros do backend | Logs da hospedagem nas últimas 24 h, agrupados por mensagem |

*Pronto quando* a tabela estiver preenchida com números e cada erro tiver mensagem e local. Esta é a linha de base do RNF02 do [PRD](PRD.md).

## Passo 3. Causa do "só abre sem cache"

Teste cada hipótese, registre o resultado (confirmada ou descartada, com a evidência) e só então corrija:

1. **Arquivos antigos em cache.** O `index.html` em cache aponta para arquivos JavaScript de um deploy anterior que já não existem (erros como "ChunkLoadError", "Failed to fetch dynamically imported module" ou 404 em `.js`). Verifique service worker, PWA e `Cache-Control` do `index.html`.
2. **Sessão velha no navegador.** Um token expirado ou de outro projeto, salvo no `localStorage`, faz a renovação de sessão falhar e a tela ficar carregando. Teste apagando só as chaves do Supabase no `localStorage`.
3. **Estado salvo incompatível.** Um estado salvo pelo app num formato antigo quebra a versão nova. Procure `localStorage`/`sessionStorage` lidos na inicialização.
4. **Requisição inicial que nunca termina.** Algum `await` no carregamento inicial sem tratamento de erro ou tempo limite.

*Pronto quando* a causa estiver confirmada por um teste que reproduz o problema e passa depois da correção (RNF01).

## Passo 4. Causas da lentidão

Ordene pelas medidas do passo 2 e ataque a maior primeiro:

- **Cliente do Supabase recriado** a cada render ou requisição, em vez de uma instância única.
- **Sessão e perfil buscados de novo** a cada página, em vez de lidos uma vez e guardados no estado do app.
- **Cascata de requisições:** uma página espera a outra; dá para pedir em paralelo ou numa consulta só.
- **Consultas N+1** (uma consulta por item da lista) e `select *` trazendo colunas que a tela não usa.
- **Índices faltando** nas colunas de filtro e junção; confira com `EXPLAIN ANALYZE`.
- **Políticas RLS** com subconsulta por linha.
- **JavaScript grande** carregado de uma vez, sem divisão por página.
- **Serviço que "dorme"**: verifique se o plano de hospedagem desliga o backend quando ocioso, o que deixa a primeira requisição muito lenta.

*Pronto quando* cada causa atacada tiver o antes e o depois medidos, e as metas do RNF02 forem atingidas ou a diferença que falta estiver explicada.

## Passo 5. Erros do backend e das conexões

Para cada grupo de erro do passo 2: reproduza, escreva um teste que fica **vermelho**, corrija, veja o teste passar. Toda chamada externa (Supabase, Jira, Claude) passa a ter tempo limite, nova tentativa quando o erro for temporário e mensagem clara na tela (RNF03).

*Pronto quando* os logs de uma navegação completa pelo roteiro da demonstração (PRD, seção 8) não mostrarem erros novos.
