# Plano: "Onde você brilha" sem categoria guarda-chuva, líder responsivo, copiloto flutuante, barra lateral do RH e Sair só na barra

> Ao aprovar: copiar para `docs/plano-lider-copiloto-e-navegacao.md` e apagar a cópia de fora (memória "só a pasta do projeto"). O trabalho segue no branch atual `frente-liderado/trilha-joana-e-painel`, que ainda não tem commit. Commit só quando a usuária pedir.

## Contexto

A usuária revisou as telas e pediu 4 mudanças.

1. **"Onde você brilha" agrupa por categoria, e "Engenharia de Software" é um guarda-chuva sem sentido.** Desenvolvimento Web deveria ficar dentro dela. No banco, a categoria da empresa tem 4 especializações: Práticas de Desenvolvimento, Qualidade, Arquitetura e Fluxo de Trabalho. **Decisão:** agrupar por especialização, sem mexer no catálogo nem nos modelos de cargo.
2. **Todas as telas do líder precisam ficar responsivas.** Problemas encontrados:
   - em Desempenho, a barra de filtros gruda em `top-0` e fica escondida sob o topo do celular (`h-14`, `z-30`);
   - o `FiltroSegmentado` (`flex h-9`, sem quebra de linha) estoura em 320 px;
   - o `MaturityQuadrantChart` tem altura fixa (`h-[480px]` + `h-[400px]`), cerca de 900 px no celular;
   - no Início do líder, o título é `text-[28px]` fixo e o hero usa `py-16`;
   - o diálogo do copiloto é `h-[85vh] w-[90vw]`, sem versão para celular.
3. **O copiloto vira uma bola com o símbolo do ORBITTA no canto e abre quando o líder precisa.** O símbolo é o foguete de [public/logobr.png](../public/logobr.png): traço branco sobre cobre, 500×500, recortado em círculo. A bola abre um painel lateral à direita, em tela cheia no celular. **Decisão, revista com a imagem de referência:** o Início junta o copiloto (campo de pergunta em destaque) e o desempenho do time, em duas colunas.
4. **O RH volta a ter barra lateral, e todo "Sair" fica só na barra.** Hoje:
   - o RH usa `PaginaRh` (`App.tsx:66-72`), sem `DashboardLayout`;
   - o Sair aparece em `ContaNoTopo` (no topo de líder e liderado), em `PerfilEmpresa` (cabeçalho do RH) e na página antiga `/dashboard-liderado`;
   - o menu do RH já existe em `Sidebar.tsx:48-54` (`MENU_POR_PERFIL.rh`), só não é usado;
   - o commit 9be3683 tirou da barra um Sair que usava `useSair(aoNavegar)`; ele serve de modelo.

Regras que valem:
- cobre nunca em texto;
- ícones Lucide com traço 1,5;
- transições de até 300 ms e respeito a `prefers-reduced-motion`;
- foco com contorno cobre;
- texto sempre sobre cor sólida;
- sem emojis;
- teste vermelho primeiro.

## 1. "Onde você brilha" por especialização
- Teste antes, em [graficosDoLiderado.test.ts](../src/features/painel/graficosDoLiderado.test.ts): os grupos esperados passam a ser "Práticas de Desenvolvimento", "Qualidade" e "Outras"; nenhuma categoria aparece.
- [graficosDoLiderado.ts](../src/features/painel/graficosDoLiderado.ts): `brilhoPorCategoria` vira `brilhoPorEspecializacao`.
  - O grupo é `competencias.especializacoes.nome`.
  - Tecnologia sem competência vai para "Outras", que fica no fim.
  - O tipo vira `AreaQueBrilha { area, total, competencias }`.
- [GraficosDoLiderado.tsx](../src/features/painel/components/GraficosDoLiderado.tsx): `OndeVoceBrilha` passa a usar `area`, e a coluna do CSV muda de nome.
- `carregarMinhaEstrela`: o select passa a `competencias(nome, especializacoes(nome))`.

## 2. Copiloto flutuante (bola com o foguete)

**Estado único, só em memória:** `src/features/copiloto/CopilotoProvider.tsx` (novo).
- Contexto com `aberto`, `abrir(pergunta?)`, `fechar`, `mensagens`, `enviar(pergunta)` e `novaConversa()`.
- Usa `perguntar` de [copiloto/api.ts](../src/features/copiloto/api.ts) e `trocasParaEnviar` de [copiloto.ts](../src/features/copiloto/copiloto.ts).
- A conversa continua enquanto o líder navega e some ao recarregar, ao sair ou em "Nova conversa". Nada é gravado (PRD RF24).
- Montado no `DashboardLayout` só para quem tem perfil de líder.

**`src/features/copiloto/components/BolaDoCopiloto.tsx`** (novo):
- Botão `fixed bottom-4 right-4 md:bottom-6 md:right-6 z-40`, `h-14 w-14 rounded-full`.
- Imagem `/logobr.png` com `object-cover rounded-full` e anel `ring-2 ring-white/20`, com sombra.
- `aria-label="Abrir o copiloto"` e dica com o texto "Copiloto".
- Ao passar o mouse, `scale-105` em 200 ms, com `motion-reduce:transition-none`. Foco com `ring-marca-cobre`.
- Aparece nas rotas `/lider*`. Some com o painel aberto e na avaliação comportamental (`/lider/avaliacoes/:pessoaId`), que tem barra fixa embaixo.

**`src/features/copiloto/components/PainelDoCopiloto.tsx`** (novo, substitui o `ConversaCopiloto` em diálogo):
- Shadcn `Sheet side="right"`, `w-full sm:max-w-md`, `bg-marca-noite` e texto branco.
- Cabeçalho: bola pequena, "Copiloto", "Responde só com os dados do seu time", botão "Nova conversa" e fechar.
- Vazio: saudação (`saudacao()`) e os chips de `SUGESTOES`. Os chips usam `text-left` e podem quebrar linha.
- Conversa: as bolhas e os links atuais vêm de `ConversaCopiloto.tsx` e vão para um componente `MensagensDoCopiloto`.
  - Mostra `sem_dados` com o texto "Não achei dados do time para isso".
  - O carregando usa `CarregandoOrbita`; o erro, "Tentar de novo".
- Rodapé: `CampoPergunta` com o aviso "A conversa não é guardada."
- Esc fecha, e o foco volta para a bola.

**Testes antes** (`PainelDoCopiloto.test.tsx` e `BolaDoCopiloto.test.tsx`, com `perguntar` falso):
- a bola aparece para o líder e não para o liderado;
- clicar abre o painel com as sugestões;
- uma sugestão envia a pergunta e mostra a resposta com links;
- "Nova conversa" limpa;
- Esc fecha.

Apagar `ConversaCopiloto.tsx` depois de mover as bolhas.

## 3. Início do líder: copiloto + desempenho, no modelo da imagem de referência
A imagem enviada em 9/12 tem duas colunas:
- **à esquerda:** saudação, a pergunta grande com campo de busca e uma ilustração; embaixo, abas e cartões;
- **à direita:** um cartão escuro de perfil com 3 números, uma lista com abas e indicador à direita, e um calendário da semana.

A adaptação segue o tema espaço e as regras do produto. O Início fica em `src/features/painel/pages/InicioLider.tsx`, com a rota em `App.tsx:42` e `:117`. Grade `lg:grid-cols-[minmax(0,1fr)_22rem]`; no celular, uma coluna, com a lateral depois do principal.

**Coluna principal**
1. **Copiloto em destaque:**
   - "Olá, {nome}," (`saudacao()`) e o título "O que você quer saber do seu time?" (`text-2xl sm:text-3xl`);
   - `CampoPergunta` em versão clara (variante `claro`: fundo branco, borda névoa, botão azul com seta branca), mais os chips de `SUGESTOES`;
   - enviar ou tocar num chip chama `abrir(pergunta)` e abre o painel lateral do copiloto com a resposta;
   - no lugar do boneco da imagem, a ilustração espacial do `CabecalhoEspacial` (órbita e estrela), só no `sm:` e acima.
2. **"Desempenho do time":** abas com `FiltroSegmentado`, cada uma com um gráfico compacto reaproveitado do Desempenho, e o link "Ver desempenho completo" para `/lider/desempenho`.
   - **Competências:** os 5 "mais fortes" e os 5 "onde mais precisa crescer" (`destaquesDoTime`), em `BarrasHorizontais` com esperado e atual.
   - **Etapas:** linha das etapas comprovadas por mês (`etapasPorMes`), nos últimos 6 meses.
   - **Barreiras:** lista das barreiras abertas (`barreirasAbertas`), com o card e há quantos dias.

   Os dados vêm de um hook novo, `useDesempenhoDoTime(timeId)`, em `src/features/desempenho/hooks.ts`.
   - Ele junta o `usePainelDoTime` e a `useQuery(carregarDesempenho)` que hoje estão dentro de `Desempenho.tsx:65-99`.
   - `Desempenho.tsx` passa a usar o mesmo hook, sem duplicar consulta, e a mesma chave mantém o cache entre as duas telas.

**Coluna lateral**
1. **Cartão escuro do time** (`bg-marca-noite`, texto branco):
   - nome do time e do líder;
   - 3 números grandes: liderados, desafios abertos e etapas comprovadas no trimestre;
   - sem porcentagem nem anel por pessoa (referências: anéis só para conquistas).
2. **Lista com abas:**
   - **"Para hoje"**: o `carregarParaHoje` atual (avaliações pendentes e desenvolvimento parado);
   - **"Em atenção"**: liderados com desafio aberto ou barreira ativa, com o motivo em texto;
   - **"Sem registro"**: cards concluídos sem registro, por liderado.

   Cada linha tem iniciais, nome, motivo e, à direita, um número (contagem, não porcentagem) com link para a ficha. Pessoas em ordem alfabética.
3. **"Semana":** faixa de 5 dias (seg a sex) com marcação nos dias com prazo de ciclo de avaliação, vindo de `carregarCiclosDoTime` (`prazo_em`, `proxima_em`). Tocar num dia lista quem tem prazo, com link para `/lider/avaliacoes`.

Sem time: continua o `CriarTimeCard`.

A bola do copiloto também aparece no Início; o campo grande e a bola abrem o mesmo painel e a mesma conversa.

## 4. Responsividade das telas do líder (360, 768 e 1280 px)
- [Desempenho.tsx:112](../src/features/desempenho/pages/Desempenho.tsx): filtros com `top-14 md:top-0`; trocar `accent-[#1B59CD]` pelo token.
- `FiltroSegmentado` ([GraficosFiltraveis.tsx:97](../src/features/painel/components/GraficosFiltraveis.tsx)): `flex-wrap h-auto min-h-9`. Vale para todos que usam.
- [MaturityQuadrantChart.tsx](../src/charts/MaturityQuadrantChart.tsx):
  - gráfico em `h-[300px] sm:h-[400px] md:h-[480px]`;
  - lista em `max-h-[400px]`;
  - selos sem `translate` para fora da caixa;
  - `p-4 sm:p-6`.
- Revisar `TimeLider`, `FichaLiderado`, `AvaliacoesLider`, `AvaliacaoComportamental`, `Album` e `ConfiguracoesLider` em 360 px:
  - linhas `flex` sem `flex-wrap`;
  - textos longos sem `min-w-0`/`truncate`;
  - tabelas sem `overflow-x-auto`;
  - paddings `p-6`/`p-8` sem a versão menor para celular.

  As grades já têm fallback.

## 5. Barra lateral no RH e Sair só na barra
- [App.tsx](../src/App.tsx):
  - rotas `/rh*` com `PaginaDoPerfil perfil="rh"`; apagar `PaginaRh`;
  - `/dashboard-liderado` (página antiga, com Sair próprio) vira `<Navigate to="/liderado" replace />`;
  - apagar `src/pages/DashboardLiderado.tsx` se nada mais importar.
- [Sidebar.tsx](../src/components/Sidebar.tsx): Sair no rodapé, com `LogOut` e `useSair(aoNavegar)`, no padrão removido em 9be3683.
  - Expandida: item "Sair".
  - Recolhida: ícone com dica.
  - Gaveta do celular: item "Sair".
  - No RH, o cartão da conta mostra também o nome da empresa (hoje em `PerfilEmpresa`).
- [DashboardLayout.tsx](../src/components/DashboardLayout.tsx): tirar `ContaNoTopo` do topo do celular (linha 39) e do desktop (linha 59). O sino continua. Apagar `ContaNoTopo.tsx` e o teste dele.
- [JornadaRh.tsx](../src/features/rh/components/JornadaRh.tsx):
  - tirar `PerfilEmpresa` do cabeçalho e o logo, que já está na barra;
  - manter a faixa de passos;
  - apagar `PerfilEmpresa.tsx` e o teste dele, levando o nome da empresa para a barra;
  - atualizar os comentários "sem barra lateral" em `JornadaRh` e `RhInicio`.
- Testes antes: [Sidebar.test.tsx](../src/components/Sidebar.test.tsx) inverte as linhas 30-35, 44-51 e 92-97. A barra expandida, a recolhida e a gaveta passam a ter Sair, e clicar chama o `logout` de `authFalso`. Um teste novo confere o menu do RH na barra.
- Conferir na documentação se alguma decisão ou ADR fala em "RH sem barra lateral" e atualizar.

## Verificação
1. Vitest vermelho e depois verde (graficosDoLiderado, Sidebar, PainelDoCopiloto, BolaDoCopiloto): `cd "C:/Users/talit/Documents/orbitta-app" && npx vitest run --pool=forks --no-file-parallelism`. Sem falhas novas; as 3 de `LoginPage` já existiam.
2. `npx tsc --noEmit -p tsconfig.app.json` e eslint nos arquivos tocados.
3. `npm run dev` (http://localhost:8021) e DevTools no modo dispositivo, em 360, 768 e 1280 px:
   - **líder:** o Início em duas colunas no desktop e uma no celular; o campo de pergunta abre o painel com a resposta; as abas do desempenho trocam o gráfico; as abas da lateral listam pessoas; a semana marca prazos; a bola no canto abre o mesmo painel (tela cheia no celular), as sugestões respondem com links e Esc fecha; Desempenho com filtros visíveis abaixo do topo; Time, ficha, Avaliações, Álbum e Configurações sem rolagem horizontal;
   - **RH:** a barra lateral com Visão geral, Documentos, Conferência, Cargos e modelos e Líderes; o Sair na barra encerra a sessão e volta para `/`;
   - **liderado:** o Sair na barra e na gaveta, nada de Sair no topo; "Onde você brilha" com especializações, sem "Engenharia de Software".
