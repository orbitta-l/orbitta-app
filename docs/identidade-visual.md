# Identidade visual

Vale para a plataforma, os relatórios gerados, os PDFs e as respostas do copiloto.

## Tema: espaço e órbita

O nome ORBITTA vem da imagem dos liderados em órbita em volta do líder técnico. Cada liderado é uma **estrela em formação**: as conquistas acendem pontos de luz e a estrela só ganha brilho. Telas, ilustrações, textos de apoio e estados vazios seguem esta lógica.

| Conceito do produto | Imagem no espaço | Onde aparece |
|---|---|---|
| Time | Sistema: o líder no centro, os liderados em órbita | Painel do líder |
| Líder técnico | Centro de gravidade: dá direção ao sistema | Painel do líder |
| Liderado | Estrela em formação | Painel, progressão, card |
| Competência demonstrada, etapa comprovada, desafio superado | Ponto de luz que acende | Progressão, card |
| Trilha | Rota de voo; cada etapa é um ponto da rota | Trilha |
| Card de habilidades | Constelação do liderado, feita só de conquistas | Card, figurinha |
| Álbum de talentos | Mapa estelar da empresa | Álbum |
| Copiloto | Copiloto de navegação do líder | Copiloto |
| Empresa | Galáxia | Telas do RH, resumo executivo |

Os nomes no código, no banco e nos rótulos principais continuam os do [CONTEXT.md](CONTEXT.md) (liderado, trilha, etapa). A metáfora vive em ilustrações, títulos de apoio, estados vazios e transições. Exemplo de estado vazio na progressão: "As primeiras conquistas acendem aqui."

### A metáfora segue as regras do produto

- **Órbitas iguais.** Liderados ficam em intervalos iguais na órbita, em ordem alfabética; distância, tamanho e brilho nunca comparam colegas (regra 24).
- **Brilho só sobe.** O brilho vem só de conquistas. Dificuldades, desafios e barreiras aparecem como texto e lista no painel do líder e deixam a estrela como está (regras 6 e 25).
- **Imagens de perda ficam longe das pessoas.** Queda, colisão, estrela apagada, "fora de órbita" e buraco negro nunca representam um liderado.
- **Visibilidade.** Maturidade e prontidão nunca viram tamanho, cor ou brilho de estrela em telas que o liderado ou outros líderes veem.
- **Leveza.** O fundo estrelado é estático, em SVG ou CSS, sem canvas nem partículas. Transições duram até 300 ms, animam só `transform` e `opacity` e se desligam com `prefers-reduced-motion`. Nenhum efeito atrasa a primeira tela (RNF02). Movimentos de ambiente (o ponto na órbita do cabeçalho, o brilho das estrelas e o foguete da trilha espacial) podem durar mais, porque não seguram nenhum conteúdo, e também param com `prefers-reduced-motion`.
- **Contraste.** Texto fica sempre sobre uma cor sólida da tabela de combinações aprovadas, nunca direto sobre o fundo estrelado.

### Trilha espacial do Início do liderado

O topo do Início do liderado (`src/features/painel/components/TrilhaEspacial.tsx`) mostra a trilha como uma rota no espaço, de largura toda, sobre o degradê noite do tema.

- A estrela do liderado fica no começo do caminho; cada etapa é um planeta, com as comprovadas primeiro (por data) e depois as abertas (por prioridade).
- **Estados, sempre com texto:** comprovada é um planeta cobre cheio com o rótulo "comprovada"; a atual tem anel branco que pulsa devagar e o rótulo "agora: {passo}"; as próximas têm contorno tracejado em névoa e o rótulo "próxima". Nomes em branco, estados em névoa.
- O trecho percorrido é contínuo em cobre; o que falta, tracejado em névoa.
- Na entrada, um foguete em traço fino percorre o caminho até a etapa atual, uma vez, em cerca de 2,5 s. Com "reduzir movimento", ele já aparece parado e nada pisca.
- Com mais de 7 etapas, a rota mostra 7, com a atual e as 3 anteriores, e conta as que ficaram de fora.
- No celular, a rota vira uma linha do tempo vertical com os mesmos estados.
- Cada planeta é um link para a trilha, com rótulo acessível ("JWT, etapa atual: Praticar") e foco em contorno cobre.

## Sem emojis

A plataforma comunica só com texto e os ícones de linha da seção [Ícones](#ícones). Isso vale para a interface, as notificações, os relatórios, as respostas da IA, os commits e os documentos. Todo texto gerado pela IA passa por um filtro que remove caracteres `\p{Extended_Pictographic}` antes de chegar à tela, e os prompts pedem respostas sem emojis.

## Ícones

Um único conjunto: [Lucide](https://lucide.dev/guide/), ícones de linha num quadro de 24 × 24 px, licença ISC. Ele cobre o tema com `orbit`, `telescope`, `sparkle`, `rocket`, `satellite` e `moon-star`.

- Traço de 1,5 px (`strokeWidth` 1,5; o padrão do Lucide é 2), para o desenho mais leve.
- Só contorno: sem preenchimento, sem duas cores, sem sombra.
- Cor do texto ao lado (tokens de texto); a cor de estado só entra em erro, aviso e sucesso.
- Tamanhos 16, 20 e 24 px.
- Ícone acompanha um rótulo; quando aparece sozinho, tem `aria-label`.
- Importe só os ícones usados, para o pacote do site continuar pequeno.

Se a equipe quiser um traço ainda mais fino, a alternativa é o [Phosphor](https://github.com/phosphor-icons/homepage) no peso Thin (licença MIT), trocando o conjunto inteiro; os dois conjuntos nunca convivem.

## Cores da marca

| Token | Cor | Uso |
|---|---|---|
| `--cor-preto` | `#000303` | Fundo mais profundo (rodapé); texto no tema claro |
| `--cor-noite` | `#090F24` | Fundo da aplicação no tema escuro |
| `--cor-azul` | `#012873` | Marca: botão primário, cabeçalho, item selecionado; texto de destaque no tema claro |
| `--cor-cobre` | `#E09F7D` | Destaque: fundo da ação principal da tela, foco, conquistas, ícones decorativos. Nunca em texto |
| `--cor-nevoa` | `#CFD0CE` | Texto secundário e bordas no tema escuro; fundo de superfície no tema claro |
| `--cor-branco` | `#FFFFFF` | Texto principal no tema escuro; fundo do tema claro |

Tema padrão proposto: **escuro** na plataforma; **claro** em relatórios impressos e PDFs (PRD, Decisões pendentes).

### Combinações de texto aprovadas

Contraste WCAG calculado em 5 dez. 2026. Texto comum precisa de 4,5:1; texto grande e ícones, de 3:1.

| Texto | Fundo | Contraste |
|---|---|---|
| branco | noite | 19,0 |
| névoa | noite | 12,3 |
| branco | azul | 13,5 |
| névoa | azul | 8,7 |
| preto | cobre | 9,3 |
| preto | branco | 20,7 |
| azul | branco | 13,5 |
| noite | névoa | 12,3 |

No tema claro, o texto é preto ou azul. Névoa (1,6:1) sobre branco fica só em fundos, bordas e elementos decorativos.

**Cobre não é cor de texto**, em nenhum tema (decisão da equipe em 8 dez. 2026). Ele fica em fundos (botão de destaque, com texto preto), ícones decorativos, bordas e foco. Rótulos e subtítulos sobre fundo escuro usam névoa ou branco.

**Barra lateral e cabeçalho por perfil** (decisão da equipe em 8 dez. 2026, substitui a barra lateral clara). Cada perfil tem uma cor de tema que pinta a barra lateral e a faixa do cabeçalho das telas; a cor segue a área da rota, então quem tem dois perfis vê a cor da área em que está. Tokens em `src/index.css` (`--tema-*`) e `src/shared/ui/tema.ts`.

| Perfil | Fundo (degradê) | Texto | Item selecionado | Imagem |
|---|---|---|---|---|
| Líder técnico | azul `#012873` para `#021A4D` | branco; secundário névoa | fundo branco, texto azul | Centro de gravidade |
| Liderado | noite `#090F24` para `#16204A` | branco; secundário névoa | fundo cobre, texto preto | Céu onde a estrela se forma |
| RH | cobre `#E09F7D` para `#D38A63` | preto; secundário noite | fundo noite, texto branco | Galáxia da empresa |

Sobre o tema cobre, o botão de destaque vira noite com texto branco (classe `sobre-tema`). O fundo das páginas é uma névoa azulada clara (`hsl(220 33% 95%)`), e os cartões continuam brancos.

**Tema escuro** (decisão da equipe em 9 dez. 2026). Segue o sistema por padrão e se troca no botão de lua da barra lateral ou em Configurações; a escolha fica salva no navegador (`orbitta-tema`). Tokens em `.dark` (`src/index.css`), com contraste testado em `src/shared/ui/contraste.test.ts`:

| Token | Cor | Uso |
|---|---|---|
| fundo | noite `hsl(227 60% 9%)` | página |
| cartão | `hsl(228 45% 14%)` | cartões e painéis |
| texto | branco | texto principal |
| texto suave | névoa `hsl(90 2% 81%)` | descrições e eixos |
| primário | azul claro `hsl(219 98% 77%)`, texto noite | botões e links |
| borda | `hsl(228 30% 26%)` | bordas e grade dos gráficos |

No escuro, os gráficos usam a escala azul clara de `paletaGrafico(estado, escuro)` (`src/features/painel/estado.ts`), a grade `#2A3456` e os eixos em névoa. Cobre continua fora do texto.

Componentes:
- botão primário: fundo azul, texto branco;
- botão de destaque: fundo cobre, texto preto;
- foco do teclado: contorno cobre de 2 px.

## Tipografia

| Fonte | Uso | Regras |
|---|---|---|
| [Michroma](https://fonts.google.com/specimen/Michroma) | Logotipo e título de página | Só títulos curtos, a partir de 20 px; é larga e cansa em textos longos |
| [Belleza](https://fonts.google.com/specimen/Belleza) | Subtítulos, títulos de seção e de cards, nome na figurinha | A partir de 16 px |
| [Poppins](https://fonts.google.com/specimen/Poppins) | Todo o resto: corpo, tabelas, formulários, botões, números, gráficos | Pesos 400, 500 e 600 |

Carregue com `font-display: swap` e alternativas do sistema (`"Michroma", "Poppins", sans-serif` etc.), para a página nunca ficar sem texto enquanto a fonte baixa.

## Gráficos

Cores validadas com o validador de paletas (verificação de daltonismo, separação, contraste) contra o fundo branco e o fundo `#090F24`. As cores da marca, como estão, não servem para série de gráfico: o azul `#012873` é escuro demais para o fundo noite, e o cobre `#E09F7D` tem pouco contraste sobre branco. Por isso há tons de gráfico derivados dos mesmos matizes.

| Função | Claro | Escuro |
|---|---|---|
| Série 1 (azul) | `#1B59CD` | `#1B59CD` |
| Série 2 (cobre) | `#D87D4B` | `#D87D4B` |
| Escala de intensidade (azul, do menor ao maior) | `#90B8FE` `#5791FC` `#2E6CE2` `#0949BC` `#012873` | `#0546B9` `#2B69DE` `#508DFF` `#8BB4FE` `#CEDFFD` |
| Erro (com ícone e rótulo) | `#B42318` | `#F97066` |
| Aviso (com ícone e rótulo) | `#B54708` | `#FDB022` |
| Sucesso (com ícone e rótulo) | `#067647` | `#47CD89` |

As cores de estado ficam reservadas para estados e nunca viram série de gráfico.

### Regras

- Até 2 séries por gráfico, na ordem azul e depois cobre. Com mais categorias, use barras de uma cor só com o nome no eixo, ou pequenos gráficos lado a lado.
- Uma escala por gráfico; nunca dois eixos verticais.
- Pessoas aparecem em ordem alfabética, nunca do melhor para o pior (regra 24).
- Textos, valores e legendas usam as cores de texto, nunca a cor da série.
- Com 2 séries, legenda sempre visível. Todo gráfico tem dica ao passar o mouse e uma tabela alternativa.
- Marcas finas, 2 px de espaço entre barras e pontas arredondadas de 4 px.
- Filtros numa linha só, acima do gráfico que recortam (componentes em `src/features/painel/components/GraficosFiltraveis.tsx`). Com mais de 8 barras, o gráfico vira barras deitadas, em ordem do maior para o menor, com as 10 primeiras e o botão "Mostrar todas" (`src/features/painel/barras.ts`); nunca rola na horizontal nem estica a página.

### Gráficos do painel

| Informação | Forma |
|---|---|
| Competências do time (quantas pessoas comprovaram e quantas declararam) | Barras verticais: comprovaram na série 1, declararam na série 2; filtros de tipo, categoria e especialização |
| Barreiras por categoria | Barras verticais, série 1; filtros de período e de liderado |
| Etapas comprovadas ao longo do tempo | Linha, série 1; com comparação, série 2 |
| Contagem por maturidade (em formação a M4) | Barras verticais na escala de intensidade; filtro de visão (geral, técnica, comportamental) |
| Competências de um liderado (ficha) | Radar de 0 a 4 (anéis M1 a M4): comprovado na série 1, declarado na série 2 com traço tracejado; filtros de tipo, origem, categoria, especialização e competências; de 3 a 16 eixos; a lista por competência é a tabela do radar |
| Matriz de competências do time | Grade de células na escala de intensidade, pessoas em ordem alfabética |
| Início do liderado: ritmo de conquistas | Linha por mês: evidências do trabalho na série 1, etapas comprovadas na série 2 tracejada; filtro de período |
| Início do liderado: dificuldade caindo | Linha de uma tecnologia por vez (filtro), eixo de 1 a 5 com as frases do registro e referência tracejada em 3; só para a própria pessoa, nunca baixa nível |
| Início do liderado: onde você brilha | Barras horizontais de evidências do trabalho por área, série 1; ao tocar, a lista das evidências com link |
| Progressão do liderado | Lista de etapas com marcação de concluída; sem número, sem medidor de porcentagem |
| Alertas | Lista com ícone e rótulo de aviso, não gráfico |

## Fontes consultadas

- LUCIDE. **Lucide**: guide. [S. l.], 2026. Disponível em: <https://lucide.dev/guide/>. Acesso em: 5 dez. 2026.
- LUCIDE. **Stroke width**. [S. l.], 2026. Disponível em: <https://lucide.dev/guide/react/basics/stroke-width>. Acesso em: 5 dez. 2026.
- LUCIDE. **Icon design guide**. [S. l.], 2026. Disponível em: <https://lucide.dev/contribute/icons/specification>. Acesso em: 5 dez. 2026.
- LUCIDE. **License**. [S. l.], 2026. Disponível em: <https://lucide.dev/license>. Acesso em: 5 dez. 2026.
- PHOSPHOR ICONS. **Phosphor Icons homepage**. GitHub, 2026. Disponível em: <https://github.com/phosphor-icons/homepage>. Acesso em: 5 dez. 2026.
