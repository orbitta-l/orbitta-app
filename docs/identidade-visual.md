# Identidade visual

Vale para a plataforma, os relatórios gerados, os PDFs e as respostas do copiloto.

## Tema: espaço e órbita

O nome ORBITTA vem da imagem dos liderados em órbita em volta do líder técnico. Cada liderado é uma **estrela em formação**: as conquistas acendem pontos de luz e a estrela só ganha brilho. Telas, ilustrações, textos de apoio e estados vazios seguem esta lógica.

| Conceito do produto | Imagem no espaço | Onde aparece |
|---|---|---|
| Time | Sistema: o líder no centro, os liderados em órbita | Painel do líder |
| Líder técnico | Centro de gravidade: dá direção ao sistema | Painel do líder |
| Liderado | Estrela em formação | Painel, progressão, card |
| Competência demonstrada, etapa comprovada, barreira superada | Ponto de luz que acende | Progressão, card |
| Trilha | Rota de voo; cada etapa é um ponto da rota | Trilha |
| Card de habilidades | Constelação do liderado, feita só de conquistas | Card, figurinha |
| Álbum de talentos | Mapa estelar da empresa | Álbum |
| Copiloto | Copiloto de navegação do líder | Copiloto |
| Empresa | Galáxia | Telas do RH, resumo executivo |

Os nomes no código, no banco e nos rótulos principais continuam os do [CONTEXT.md](CONTEXT.md) (liderado, trilha, etapa). A metáfora vive em ilustrações, títulos de apoio, estados vazios e transições. Exemplo de estado vazio na progressão: "As primeiras conquistas acendem aqui."

### A metáfora segue as regras do produto

- **Órbitas iguais.** Liderados ficam em intervalos iguais na órbita, em ordem alfabética; distância, tamanho e brilho nunca comparam colegas (regra 24).
- **Brilho só sobe.** O brilho vem só de conquistas. Dificuldades, barreiras e impedimentos aparecem como texto e lista no painel do líder e deixam a estrela como está (regras 6 e 25).
- **Imagens de perda ficam longe das pessoas.** Queda, colisão, estrela apagada, "fora de órbita" e buraco negro nunca representam um liderado.
- **Visibilidade.** Maturidade e prontidão nunca viram tamanho, cor ou brilho de estrela em telas que o liderado ou outros líderes veem.
- **Leveza.** O fundo estrelado é estático, em SVG ou CSS, sem canvas nem partículas. Transições duram até 300 ms, animam só `transform` e `opacity` e se desligam com `prefers-reduced-motion`. Nenhum efeito atrasa a primeira tela (RNF02).
- **Contraste.** Texto fica sempre sobre uma cor sólida da tabela de combinações aprovadas, nunca direto sobre o fundo estrelado.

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
| `--cor-preto` | `#000303` | Fundo mais profundo (barra lateral, rodapé); texto no tema claro |
| `--cor-noite` | `#090F24` | Fundo da aplicação no tema escuro |
| `--cor-azul` | `#012873` | Marca: botão primário, cabeçalho, item selecionado; texto de destaque no tema claro |
| `--cor-cobre` | `#E09F7D` | Destaque: ação principal da tela, foco, conquistas, links no tema escuro |
| `--cor-nevoa` | `#CFD0CE` | Texto secundário e bordas no tema escuro; fundo de superfície no tema claro |
| `--cor-branco` | `#FFFFFF` | Texto principal no tema escuro; fundo do tema claro |

Tema padrão proposto: **escuro** na plataforma; **claro** em relatórios impressos e PDFs (PRD, Decisões pendentes).

### Combinações de texto aprovadas

Contraste WCAG calculado em 5 dez. 2026. Texto comum precisa de 4,5:1; texto grande e ícones, de 3:1.

| Texto | Fundo | Contraste |
|---|---|---|
| branco | noite | 19,0 |
| névoa | noite | 12,3 |
| cobre | noite | 8,5 |
| branco | azul | 13,5 |
| cobre | azul | 6,1 |
| névoa | azul | 8,7 |
| preto | cobre | 9,3 |
| preto | branco | 20,7 |
| azul | branco | 13,5 |
| noite | névoa | 12,3 |

No tema claro, o texto é preto ou azul. Cobre (2,2:1) e névoa (1,6:1) sobre branco ficam só em fundos, bordas e elementos decorativos.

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

### Gráficos do painel

| Informação | Forma |
|---|---|
| Competências demonstradas (quantas pessoas dominam cada uma) | Barras horizontais, série 1 |
| Impedimentos por categoria | Barras horizontais, série 1, com o tempo travado no rótulo |
| Etapas comprovadas ao longo do tempo | Linha, série 1; com comparação, série 2 |
| Contagem por maturidade (M1 a M4) | Barras na escala de intensidade |
| Matriz de competências do time | Grade de células na escala de intensidade, pessoas em ordem alfabética |
| Progressão do liderado | Lista de etapas com marcação de concluída; sem número, sem medidor de porcentagem |
| Alertas | Lista com ícone e rótulo de aviso, não gráfico |

## Fontes consultadas

- LUCIDE. **Lucide**: guide. [S. l.], 2026. Disponível em: <https://lucide.dev/guide/>. Acesso em: 5 dez. 2026.
- LUCIDE. **Stroke width**. [S. l.], 2026. Disponível em: <https://lucide.dev/guide/react/basics/stroke-width>. Acesso em: 5 dez. 2026.
- LUCIDE. **Icon design guide**. [S. l.], 2026. Disponível em: <https://lucide.dev/contribute/icons/specification>. Acesso em: 5 dez. 2026.
- LUCIDE. **License**. [S. l.], 2026. Disponível em: <https://lucide.dev/license>. Acesso em: 5 dez. 2026.
- PHOSPHOR ICONS. **Phosphor Icons homepage**. GitHub, 2026. Disponível em: <https://github.com/phosphor-icons/homepage>. Acesso em: 5 dez. 2026.
