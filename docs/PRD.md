# PRD · ORBITTA MVP completo

- Versão: 1.0, 5 dez. 2026
- Entrega: partes principais prontas até 9/12/2026 (quarta); demonstração em 11/12/2026, com dados fictícios
- Fonte das regras de negócio: [solucao.md](solucao.md) (citadas como "regra N"); termos: [CONTEXT.md](CONTEXT.md)
- Diagramas: [fluxo de dados](diagramas/fluxo-de-dados.svg), [arquitetura do MVP](diagramas/arquitetura-mvp.svg)

## 1. Problema e objetivo

Líderes técnicos sobrecarregados não conseguem ligar as tarefas do dia a dia ao desenvolvimento do liderado, e a rotatividade sobe, sobretudo no início de carreira. O ORBITTA lê o trabalho real no quadro, transforma em evidências e devolve um caminho de desenvolvimento comprovado no próprio trabalho, sem formulário a mais e sem carga nova para o líder.

**Objetivo desta versão:** as partes principais do [fluxo de dados](diagramas/fluxo-de-dados.svg) funcionam de ponta a ponta até 9/12, em forma simples, a partir de um quadro de demonstração no Jira; as demais entram na ordem do [backlog](backlog.md) se houver tempo. Qualidade de produção (carga, auditoria de segurança, várias empresas) fica para depois.

## 2. Perfis

| Perfil | Quem é | O que faz no MVP |
|---|---|---|
| Liderado | Estagiário ou profissional em início de carreira | Registra os próprios cards em Meus cards; responde autoavaliação; declara interesses; envia currículo; segue e ajusta a trilha; envia provas; vê o próprio card |
| Líder técnico | Lidera um time | Início com o copiloto, time, avaliações trimestrais, desempenho do time, alertas e notificações, revisão do relatório de estágio, prévia do resumo executivo, álbum |
| RH | Gestão de pessoas | Envia documentos; aprova modelos e rubricas; define prioridades e fornecedores; atende pedidos de revisão |
| Diretoria | Superiores do líder | Lê o resumo executivo agregado |

Uma pessoa pode ter mais de um perfil (ex.: líder que também é liderado de outro líder).

## 3. Matriz de visibilidade

A função de visibilidade aplica esta tabela. "Time" = só pessoas do time que a pessoa lidera. Células com **?** estão em "Decisões pendentes"; até a decisão, elas ficam **negadas**.

| Dado | Liderado (sobre si) | Líder técnico (time) | RH | Diretoria | Outros líderes |
|---|---|---|---|---|---|
| Registros do card (tecnologias, dificuldade, barreira, ajuda) | sim | sim | ? | não | não |
| Desafios individuais | sim | sim | ? | não | não |
| Desafios do time | sim, sem nomes | sim | ? | só contagem agregada | não |
| Trilha e etapas | sim | sim | ? | só etapas comprovadas, agregadas | não |
| Maturidade e prontidão (números) | só se pedir (regra 11) | sim | sim | só contagem por nível, agregada | não |
| Progressão de carreira sem número | sim | sim | sim | não | não |
| Autoavaliação e interesses | sim | sim | ? | não | não |
| Avaliação comportamental | ? | sim (autor) | sim | não | não |
| Relatório de estágio | sim (Lei 11.788, art. 9º, VII) | sim | sim | não | não |
| Card de habilidades e figurinha | sim | sim | sim | não | sim, se a pessoa não saiu da busca |
| Quem viu ou guardou a figurinha | sim | não | não | não | não |
| Foto de perfil (decisão de 9/12/2026: toda a empresa; só a própria pessoa troca) | sim | sim | sim | sim | sim |
| Resumo executivo | não | prévia do próprio time | ? | sim, grupos com 5+ | não |
| Registro de uso de IA | não | não | não | não | não (só a equipe técnica) |

Testes obrigatórios: um caso permitido e um negado para cada linha.

## 4. Formato do registro do card

O liderado registra cada card dentro do ORBITTA, na tela **Meus cards** (`/liderado/cards`), num fluxo guiado de uma pergunta por vez, com barra de progresso, em até um minuto ([ADR 0014](adr/0014-registro-do-card-no-orbitta.md)). Do quadro, o ORBITTA só lê chave, link, título, responsável e status.

| Pergunta | Resposta | Regra |
|---|---|---|
| Tecnologias usadas | Chips do catálogo `tecnologias`, com busca e apelidos ("reactjs" → React) | Regra 2 |
| Dificuldade | 1 a 5, com uma frase de apoio em cada nota; com 4 ou 5, texto curto opcional "O que foi mais difícil?" | Regras 3 e 6 |
| Barreira | Nenhuma, rede ou infraestrutura, acesso ou permissão, ambiente ou ferramenta fora do ar, dependência de outro time, cliente ou fornecedor, outro (texto) | Regra 4; [ADR 0011](adr/0011-barreira-e-obstaculo-externo.md) |
| Ajuda | "Alguém te ajudou?", com os nomes do time | Regra 5 |

- Um registro por card e pessoa, atualizável: a dificuldade pode mudar durante o desenvolvimento e a barreira pode ser marcada assim que acontecer. Card concluído sem registro ganha o botão "Fechar registro".
- O texto da dificuldade vai só para o extrator (RF05); fica guardado só o tema.
- O tempo travado de uma barreira vai da marcação até ela voltar para "nenhuma" ou o card ser concluído.
- A escrita passa só pela Edge Function `registrar-card`, que confere se o card é de quem registra.

## 5. Requisitos funcionais

Cada requisito tem critérios de aceite verificáveis. "IA" indica chamada ao módulo único de IA.

### Acesso

- **RF01 Login por perfil.** Login pelo Supabase Auth; o menu mostra só as telas dos perfis da pessoa.
  - Aceite: sessão expirada leva ao login sem tela em branco; trocar de perfil não exige novo login.
- **RF02 Função de visibilidade.** Uma função única aplica a seção 3 a telas, relatórios e chamadas à IA.
  - Aceite: testes da seção 3 passam; nenhuma consulta de tela lê tabelas sem passar por ela (verificável por busca no código).

### Quadro e evidências

- **RF03 Conector do Jira.** Lê, só com leitura, os cards alterados desde a última sincronização, 1 vez por dia e pelo botão "sincronizar agora": chave, link, título, responsável, status (do `statusCategory`: a fazer, em andamento, concluído) e data de conclusão. Não lê a descrição. No fim, confere a comprovação de etapas (RF20) dos cards concluídos.
  - Aceite: sincronização registrada em `sincronizacoes` com cards lidos e erros; uma falha num card não interrompe os outros; um teste confere que a descrição do card não é pedida ao Jira.
- **RF04 Registro do card.** Tela Meus cards e Edge Function `registrar-card` (seção 4): grava ou atualiza o registro e as tecnologias, chama o extrator (RF05) quando há texto de dificuldade 4 ou 5, grava as evidências (RF06; a ajuda vira evidência positiva para quem ajudou) e recalcula desafios, maturidade e prontidão e a comprovação de etapas (RF14, RF12, RF20) com as mesmas regras da sincronização. Substitui o leitor do bloco ([ADR 0014](adr/0014-registro-do-card-no-orbitta.md)).
  - Aceite: o liderado não registra em card de outra pessoa; editar atualiza o mesmo registro, sem duplicar; o texto bruto da dificuldade não é gravado; dificuldade 5 não reduz maturidade; card concluído sem registro aparece no contador do líder, só como lembrete.
- **RF05 Extrator de texto livre (IA, extração).** Só para dificuldade 4 ou 5 com texto: devolve o tema da dificuldade e a tecnologia relacionada, em JSON.
  - Aceite: o texto bruto não é guardado, só o resultado; uma falha da IA deixa o registro sem tema, sem impedir que ele seja salvo.
- **RF06 Base de evidências.** Cada evidência guarda pessoa, competência, tipo, força, origem e link.
  - Aceite: na tela, toda evidência abre a origem (card, etapa, currículo, autoavaliação).

### Entradas das pessoas

- **RF07 Autoavaliação em situações.** Perguntas concretas tiradas do modelo de cargo aprovado, ao entrar e a cada trimestre ([ADR 0015](adr/0015-ciclo-trimestral-e-area-do-lider.md)).
  - Aceite: as respostas viram evidência fraca; a autoavaliação sozinha nunca sobe nível (regra 10.3).
- **RF08 Interesses.** O liderado escolhe temas que quer desenvolver.
- **RF09 Currículo (IA).** PDF enviado vira lista de competências, como evidência fraca.
  - Aceite: o arquivo fica no Supabase Storage com acesso só do dono, do líder e do RH.
- **RF10 Avaliação comportamental trimestral (IA).** A IA sugere um rascunho a partir da autoavaliação e dos registros de ajuda; o líder ajusta e confirma.
  - Aceite: o líder conclui em uma tela; a lista "avaliações pendentes" diminui; o ciclo fecha, a maturidade é recalculada, o próximo ciclo fica agendado para 3 meses depois e o liderado é notificado ([ADR 0015](adr/0015-ciclo-trimestral-e-area-do-lider.md)).

### Carreira

- **RF11 Modelos de cargo e rubricas (IA).** A partir dos documentos do RH e de CBO/SFIA, a IA gera um modelo de cargo e uma rubrica observável por competência e nível (regra 14).
  - Aceite: o resultado chega como rascunho; só um modelo aprovado pelo RH entra nos cálculos.
- **RF12 Maturidade e prontidão.** Cálculo em código, sem IA, conforme a regra 10.
  - Aceite (testes): dificuldade alta nunca reduz nível; competência sem oportunidade = "não observada"; pouca evidência = "em formação"; cada número mostra as evidências que o compõem.
- **RF13 Progressão do liderado.** Próximo nível, competências demonstradas e etapas que faltam, sem número. Botão "pedir meu nível" mostra o número ao próprio liderado.

### Diagnóstico

- **RF14 Desafios.** Individual: dificuldade 4 ou 5 na mesma tecnologia em N cards dentro de D dias. Do time: o mesmo desafio em P pessoas do time. N, D e P são parâmetros (proposta: 2, 30 e 2).
  - Aceite: um desafio vira "superado" quando a etapa ligada a ele é comprovada.
- **RF15 Barreiras.** Obstáculos de fora do time: contagem por categoria e tempo travado por time (da marcação da barreira no registro até ela voltar para "nenhuma" ou o card ser concluído).
  - Aceite: aparecem no painel do líder e, agregados, no resumo executivo; não indicam necessidade de aprendizagem.
- **RF16 Necessidades da empresa.** Tecnologias de todos os quadros, ponderadas pelo uso, mais as prioridades do RH.
- **RF17 Alertas.** "Desenvolvimento parado" quando um desafio fica sem etapa ou uma etapa fica sem avanço por X dias (proposta: 14).

### Trilha

- **RF18 Geração da trilha (IA + busca).** Une desafios, interesses e necessidades em até 3 etapas ativas, sendo no máximo 1 de interesse sem necessidade, com prioridade menor (regras 17 a 20). Conteúdos vêm primeiro dos fornecedores preferidos do RH; depois, da busca na web com só o tema.
  - Aceite: a trilha entra sem aprovação do líder; nunca vira card do quadro.
- **RF19 Etapa.** Passos entender (um conteúdo, no trecho certo), praticar, aplicar, comprovar. O liderado pode ajustar ou pedir alteração.
- **RF20 Comprovação.** Card novo com a mesma tecnologia e dificuldade menor fecha a etapa; sem a tecnologia no projeto, mini projeto ou certificado, conferido pela IA contra o objetivo da etapa (regra 21).
  - Aceite: a etapa comprovada gera evidência forte e atualiza o desafio.
- **RF21 Linha do tempo e trilha compartilhada.** Conquistas em ordem de data; quem tem o mesmo desafio do time vê a mesma trilha. Sem ranking.

### Líder técnico

- **RF22 Painel do time.** Competências demonstradas (quantas pessoas dominam cada uma), origem de cada gap, desafios, barreiras por categoria, evolução das etapas, alertas, maturidade e prontidão, avaliações pendentes. Na área do líder, a tela Desempenho reúne os gráficos; os destaques do time ("mais fortes" e "onde o time mais precisa crescer") são competências, nunca pessoas ([ADR 0015](adr/0015-ciclo-trimestral-e-area-do-lider.md)).
  - Aceite: sem abas de gênero ou faixa etária; sem "média de desempenho".
- **RF23 Comparação.** Compara de 2 a 4 liderados do próprio time por competência (radar e tabela), em ordem alfabética, sem ordenar do melhor para o pior; só o líder vê.
- **RF24 Copiloto (IA).** Responde perguntas do líder usando só evidências do próprio time; cada afirmação tem link da origem.
  - Aceite: pergunta sobre pessoa de outro time recebe "sem acesso"; a conversa não é guardada; o uso vai para `uso_ia`.
- **RF25 Relatório de estágio (IA).** Rascunho semestral de atividades do estagiário; o líder revisa; o estagiário vê (Lei 11.788, art. 9º, VII).

### RH e diretoria

- **RF26 Configuração do RH.** Envio de documentos; aprovação de modelos e rubricas; prioridades; fornecedores preferidos.
- **RF27 Pedidos de revisão.** O liderado pede revisão de um número; o RH responde (LGPD, art. 20).
- **RF28 Resumo executivo (IA).** Mensal, por time, com etapas comprovadas, desafios do time superados, contagem por maturidade, barreiras por categoria com tempo travado e rotatividade antes e depois (regra 30).
  - Aceite: grupos com menos de 5 pessoas somam à área; nunca aparece nome nem código; o líder vê a prévia 2 dias antes e pode enviar quando quiser.

### Talentos e saída

- **RF29 Card de habilidades e figurinha.** Gerados das conquistas; a figurinha tem foto e 3 competências de destaque.
  - Aceite (teste): nunca exibem maturidade, prontidão, dificuldade ou desafio não superado.
- **RF30 Álbum.** Busca por competência comprovada; aviso ao liderado quando um líder vê ou guarda; opção de sair da busca.
- **RF31 Saída da empresa.** Tela de consentimento para a base de talentos, com finalidade escrita e revogação. Sem consentimento, os dados individuais são apagados e ficam só agregados anônimos (regra 31).

### Operação

- **RF32 Uso de IA.** Cada chamada registra funcionalidade, modelo, tokens e custo; limite de gasto configurado na Claude Console.

## 6. Requisitos não funcionais

| ID | Requisito | Critério |
|---|---|---|
| RNF01 | Abre com e sem cache | Funciona em aba normal e anônima, depois de um novo deploy e com sessão expirada |
| RNF02 | Navegação rápida | Metas da equipe para a demonstração, medidas contra a linha de base de [diagnostico.md](diagnostico.md): troca de página em até 1 s depois da primeira carga; primeira carga em até 3 s |
| RNF03 | Erros visíveis | Toda falha mostra mensagem e caminho de volta; nunca tela em branco ou carregamento infinito |
| RNF04 | Segredos | Chaves só no backend, em variáveis de ambiente; nada sensível no código do navegador |
| RNF05 | Privacidade | Seção 3 aplicada; minimização (regra de armazenamento); RLS por empresa no banco |
| RNF06 | Idioma | Interface em português, com os termos do CONTEXT.md |
| RNF07 | Sem emojis | Nenhum emoji na interface, notificações, relatórios ou respostas da IA; teste que passa texto com emoji pelo filtro de saída da IA e confere que ele sai sem |
| RNF08 | Identidade visual | Tema espaço, ícones, cores, fontes e gráficos conforme [identidade-visual.md](identidade-visual.md); texto sempre numa combinação de contraste aprovada; nenhuma imagem da metáfora compara liderados ou mostra perda |

## 7. Dados de demonstração

Todos fictícios e assim apresentados na batalha.
- 1 empresa, 1 RH, 1 diretoria, 2 áreas.
- Time A com 1 líder e 6 liderados (5+ para os agregados aparecerem); time B com 1 líder e 3 liderados (para mostrar a soma à área).
- Quadro de demonstração no Jira com cerca de 40 cards (chave, título, responsável e status, sem bloco na descrição). Os registros desses cards vêm prontos no seed, em `registros_card`, incluindo: um desafio individual, um desafio do time, barreiras de 3 categorias e ajudas entre colegas; alguns cards concluídos ficam sem registro, para o contador do líder.
- Um modelo de cargo aprovado (estagiário → júnior) e um em rascunho.
- Uma etapa já comprovada por card e uma por certificado; uma etapa parada há mais de 14 dias.

## 8. Roteiro da demonstração (aceite do MVP)

Os passos 1 a 7 usam só as partes principais e precisam funcionar até 9/12. Os passos 8 a 10 dependem das partes extras.

1. Liderado registra um card concluído em Meus cards.
2. O registro aparece como evidência, com link para o card.
3. Painel do líder mostra o desafio do time e as barreiras por categoria.
4. Liderado abre a trilha: 3 etapas, com conteúdo de fornecedor do RH.
5. Liderado comprova uma etapa num card com dificuldade menor; o desafio vira "superado"; a progressão avança, sem número.
6. Líder pergunta ao copiloto "quem pode ajudar em testes?" e recebe resposta com links.
7. Líder revisa o relatório de estágio pré-preenchido.
8. RH aprova um modelo de cargo gerado pela IA.
9. Diretoria vê o resumo executivo sem nomes; o time B aparece somado à área.
10. Outro líder encontra uma figurinha no álbum; o liderado recebe o aviso.

## 9. Fora do escopo desta versão

Várias empresas no mesmo banco, retenção zero contratada, IA na borda, conectores do Azure DevOps e do Trello, aplicativo móvel, integrações de folha ou ponto.

## 10. Decisões pendentes

Até a equipe decidir, siga a proposta entre parênteses e registre a escolha.
1. ~~Escala de prioridade do bloco~~: sem efeito desde a [ADR 0014](adr/0014-registro-do-card-no-orbitta.md) (o registro do card não tem prioridade).
2. O que o RH vê de registros, desafios, trilhas e autoavaliação (não vê).
3. Se o liderado vê a própria avaliação comportamental (vê depois que o líder confirma).
4. Se o RH recebe o resumo executivo (sim, igual à diretoria).
5. Parâmetros N, D, P dos desafios e X dos alertas (2, 30, 2, 14).
6. ~~Como medir "tempo travado" de barreira~~: decidido na [ADR 0014](adr/0014-registro-do-card-no-orbitta.md), da marcação da barreira até ela voltar para "nenhuma" ou o card ser concluído.
7. Migrar dados do banco atual ou começar do esquema novo com dados de demonstração (ver [modelo-de-dados.md](modelo-de-dados.md)).
8. Tema padrão da plataforma (escuro, coerente com o tema espaço; claro em relatórios impressos e PDFs).
9. Mapa da metáfora do espaço em [identidade-visual.md](identidade-visual.md#tema-espaço-e-órbita): a orientação (liderados em órbita do líder, cada liderado uma estrela em formação) está decidida; as imagens de cada conceito (rota, constelação, mapa estelar, galáxia) são proposta.
