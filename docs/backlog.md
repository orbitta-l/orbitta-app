# Backlog até a demonstração (11/12/2026)

Duas frentes trabalham em paralelo, com um branch por tarefa criado a partir de `dev` e juntado de volta em `dev`. Uma tarefa está pronta quando os critérios de aceite do RF correspondente no [PRD](PRD.md) passam e o roteiro do núcleo (PRD, seção 8, passos 1 a 7) continua funcionando.

## Partes principais: prontas até quarta, 9/12

RF01, RF02, RF03, RF04, RF05, RF06, RF12, RF13, RF14, RF15, RF18, RF19, RF20, RF22, RF24, RF25. A maturidade (RF12) usa um modelo de cargo aprovado, criado à mão no seed.

| Dia | Frente A: banco, dados e regras | Frente B: app, desempenho e IA |
|---|---|---|
| Sáb 5/12 | Passos 1 e 2 de [modelo-de-dados.md](modelo-de-dados.md): retrato do banco atual e tabela de diferenças | Passos 1 a 3 de [diagnostico.md](diagnostico.md): mapa, linha de base e causa do "só abre sem cache" |
| Dom 6/12 | Decisão de migração; migrações do esquema novo; seed de demonstração com modelo de cargo aprovado; troca das consultas antigas | Passo 4 do diagnóstico (lentidão); RF01 login; RF02 função de visibilidade com testes; base visual: tokens de cor, fontes e componentes de [identidade-visual.md](identidade-visual.md); quadro de demonstração no Jira |
| Seg 7/12 | RF03 conector, RF04 leitor do bloco, RF05 extrator, RF06 evidências | RF22 painel do líder com os gráficos de [identidade-visual.md](identidade-visual.md); RF15 impedimentos |
| Ter 8/12 | RF14 barreiras; RF12 maturidade e prontidão | RF18 trilha e conteúdos; RF19 etapa |
| Qua 9/12 | RF20 comprovação; RF13 progressão do liderado | RF24 copiloto (com filtro de emojis, RNF07); RF25 relatório de estágio |

**Fim de quarta:** as duas frentes seguem juntas os passos 1 a 7 do roteiro, do começo ao fim. O que falhar vira a primeira tarefa de quinta.

## Quinta, 10/12

1. Corrigir o que falhou no roteiro do núcleo.
2. Partes extras, só com o núcleo estável e nesta ordem (do que mais aparece na fala para o que menos aparece): RF17 alertas → RF07 a RF09 entradas do liderado → RF10 avaliação comportamental → RF11 e RF26 modelos de cargo pela IA e configuração do RH → RF28 resumo executivo → RF29 e RF30 card, figurinha e álbum → RF16, RF21, RF23, RF27, RF31, RF32.
3. Passo 5 do diagnóstico (erros restantes).
4. Ensaiar o roteiro 3 vezes e gravar um vídeo da demonstração como plano B.
5. Com o roteiro estável, juntar `dev` em `main` e demonstrar a partir de `main`.
