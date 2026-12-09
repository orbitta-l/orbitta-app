# ORBITTA: regras de negócio, arquitetura, fluxo de dados e viabilidade

- Data: 2026-12-05
- Origem: sessão de decisões com a pessoa responsável (2026-12-03 a 2026-12-05)
- Termos: ver [CONTEXT.md](CONTEXT.md)
- Evidências de base: relatório "Evidências acadêmicas da tese ORBITTA", no repositório do laboratório (projetos/orbitta/revalidations/2026-12-02-b)

Tudo o que está aqui é **decisão de desenho**, não resultado validado. As hipóteses que precisam de piloto estão listadas no fim.

> **Mudança na IA (2026-12-08):** o MVP não usa a Anthropic. Todas as funções com IA usam o plano gratuito do Gemini, e todos os dados são fictícios ([ADR 0007](adr/0007-so-gemini-e-dados-ficticios.md)). Onde este documento cita Claude Haiku ou Sonnet, leia "Gemini, tarefa de extração" e "Gemini, tarefa de julgamento". As seções de privacidade e de custo descrevem o produto com dados reais, depois do MVP.

## Visão geral

O ORBITTA é uma plataforma de análise do trabalho real com o desenvolvimento do liderado no centro. Ela permite que o líder técnico desenvolva seus liderados, principalmente estagiários e profissionais em início de carreira, sem acumular mais tarefas. Esse desenvolvimento é planejado a partir das tarefas do dia a dia e comprovado no próprio trabalho, dentro da forma de entrega que o time já usa (Scrum, Kanban).

Público: todos os liderados, com destaque para estagiários e início de carreira. **O MVP começa pelos estagiários**, porque o relatório semestral exigido pela Lei do Estágio dá à empresa um motivo imediato para adotar.

### Diferenciais

| # | Diferencial | Na fala |
|---|---|---|
| 1 | O desenvolvimento nasce do trabalho real: cada registro parte de um card que o time já usa e leva ao link dele; o liderado responde em menos de um minuto, sem formulário genérico | Rodada 1 |
| 2 | A trilha só termina quando é comprovada no trabalho, não quando o curso acaba | Rodada 1 |
| 3 | Sem carga nova para o líder: técnica automática, comportamental em cerca de 5 minutos por trimestre, relatório de estágio pré-preenchido | Rodada 1 |
| 4 | Funciona com qualquer ferramenta de quadro: só leitura de chave, título, responsável e status, sem campo novo nem mudança no jeito de usar o quadro | Rodada 2 |
| 5 | Avaliação justa e segura: dificuldades nunca contam contra, toda nota mostra a origem, diretoria só vê agregados | Rodada 2 |
| 6 | Álbum de talentos: mobilidade interna por competência comprovada | Rodada Final |

Fontes dos diferenciais: [ESTUDO..., 2026 (Korn Ferry, secundária)](https://www.abcdacomunicacao.com.br/estudo-da-korn-ferry-mostra-que-83-dos-gestores-compartilham-notas-de-desempenho-com-colaboradores-maioria-adota-pdi/); [Comini; Konuma; Santos, 2008](https://arquivo.anpad.org.br/diversos/down_zips/33/GPR-A2963.pdf); [Blume et al., 2010](https://doi.org/10.1177/0149206309352880); [Lei 11.788/2008](https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2008/lei/l11788.htm); [Assis; Braga, 2024](https://seer.uscs.edu.br/index.php/revista_gestao/article/view/8202); [LinkedIn, 2024](https://business.linkedin.com/learn/resources/workplace-learning-report-2024).

## Problema

Em empresas de tecnologia, os líderes técnicos estão sobrecarregados: são promovidos pela técnica, sem preparo para gerir pessoas, e continuam executando. Por isso, o desenvolvimento do liderado fica separado das tarefas do dia a dia organizadas em ciclos ágeis. O resultado é o aumento da rotatividade, principalmente entre profissionais em início de carreira.

## Regras de negócio

### Registro
1. O registro é o **registro do card**, feito pelo liderado dentro do ORBITTA, na tela Meus cards, um por card ([ADR 0014](adr/0014-registro-do-card-no-orbitta.md)). Do quadro, só leitura de chave, link, título, responsável e status.
2. O registro tem tecnologias, dificuldade, barreira e ajuda, respondidas uma por vez, durante o desenvolvimento ou ao concluir o card.
3. Dificuldade: nota de 1 a 5, atualizável, com texto curto opcional (sugerido para 4 ou 5).
4. Barreira (obstáculo de fora do time, antes chamado impedimento externo; [ADR 0011](adr/0011-barreira-e-obstaculo-externo.md)): lista padrão (nenhuma, rede ou infraestrutura, acesso ou permissão, ambiente ou ferramenta fora do ar, dependência de outro time, cliente ou fornecedor, outro).
5. A ajuda é opcional, informada por quem recebeu ajuda (nomes do time), e conta só como evidência positiva para quem ajudou.

### Avaliação
6. Dificuldades **nunca** reduzem maturidade nem prontidão; só evidências sobem o nível.
7. Técnica: sem avaliação manual; vem de tecnologias e dificuldades nos cards, etapas comprovadas, currículo e autoavaliação.
8. Comportamental: avaliação trimestral do líder ([ADR 0015](adr/0015-ciclo-trimestral-e-area-do-lider.md)), apoiada pela IA com a autoavaliação em situações e os registros de ajuda.
9. Para estagiários, o mesmo ciclo pré-preenche o relatório de atividades exigido a cada seis meses ([Lei 11.788/2008, art. 9º, VII](https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2008/lei/l11788.htm)), que o líder revisa e o estagiário vê.
10. Cálculo justo da maturidade:
    1. rubrica observável por competência, aprovada pelo RH;
    2. só conta o que tem evidência, com origem visível;
    3. peso pela força da evidência (card comprovado > mini projeto ou certificação > currículo > autoavaliação), e a autoavaliação nunca sobe nível sozinha;
    4. competência que o projeto não ofereceu é "não observada", não nota baixa;
    5. com pouca evidência, "em formação", não M1;
    6. conferência semestral do líder e pedido de revisão ao RH ([LGPD, art. 20](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)).
11. Maturidade (M1 a M4) e prontidão para o próximo nível (%) são vistas só pelo líder técnico e pelo RH; o liderado as recebe se pedir ([LGPD, art. 18, II](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)).
12. A prontidão indica, mas não decide, promoção; quem decide são o RH e o líder.
13. Não existe previsão de demissão por pessoa; existe alerta de desenvolvimento parado.

### Carreira
14. Modelos de cargo e rubricas são gerados pela IA a partir da missão, dos valores, dos documentos da empresa e de referências públicas ([CBO](https://cbo.mte.gov.br), [SFIA](https://sfia-online.org)), e só valem depois que o RH aprova.
15. O liderado vê a progressão de carreira (próximo nível, competências demonstradas, etapas que faltam) sem número.
16. Autoavaliação guiada, em formato de situações, ao entrar e a cada trimestre.

### Trilha
17. A trilha une o que o liderado quer desenvolver (autoavaliação e perfil) ao que beneficia a empresa (quadros de todos os projetos e prioridades declaradas pelo RH), sem ficar presa ao projeto nem ao cargo.
18. É feita fora da sprint e nunca vira card nem demanda da sprint.
19. É organizada em **etapas**, com no máximo três ativas; cada uma tem os passos entender, praticar, aplicar e comprovar.
20. Um interesse do liderado sem necessidade correspondente da empresa pode ocupar uma das três etapas, com prioridade menor.
21. A etapa só termina quando é comprovada:
    - num card real, com dificuldade menor, quando o projeto usa a tecnologia;
    - num mini projeto ou certificação, à escolha do liderado, quando não usa.
22. A trilha entra em vigor sem aprovação do líder; o liderado pode ajustá-la ou pedir alteração.
23. Os conteúdos são públicos e sugeridos pela IA, priorizando fornecedores marcados pelo RH (instituições de ensino parceiras, cursos que a empresa já paga).
24. Engajamento: linha do tempo de conquistas e trilha compartilhada entre quem tem o mesmo desafio do time. Não há ranking entre colegas: os destaques do time são sempre competências, e pessoas aparecem em ordem alfabética.

### Visibilidade e compartilhamento
25. O card de habilidades mostra só conquistas e nunca mostra maturidade, prontidão, dificuldades ou desafios não superados.
26. A figurinha (versão resumida do card) circula no álbum de talentos entre os líderes, para reconhecimento e busca por competência.
27. O liderado é avisado quando um líder vê ou guarda sua figurinha e pode sair da busca.
28. O card de habilidades nunca sai da empresa.
29. A diretoria recebe só o resumo executivo agregado por time, com no mínimo cinco pessoas por grupo; times menores são somados à área. Nunca identifica ninguém, nem por código.
30. O resumo executivo traz:
    - etapas comprovadas;
    - desafios do time superados;
    - contagem por maturidade;
    - barreiras por categoria, com o tempo de cards travados;
    - rotatividade antes e depois do ORBITTA.

    O líder recebe uma prévia dois dias antes do envio mensal e pode enviá-lo quando quiser.
31. Base de talentos: na saída, o ex-colaborador pode autorizar que seu card de habilidades e seu contato fiquem para futuras vagas na mesma empresa. A autorização vale para uma finalidade escrita e pode ser revogada ([LGPD, art. 8º, §§ 4º e 5º](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)). Sem autorização, os dados individuais são apagados e ficam só agregados anônimos (art. 16).

## Funcionalidades por perfil

| Perfil | Funcionalidades |
|---|---|
| Liderado | Bloco ORBITTA; autoavaliação em situações; interesses; trilha em etapas, que ele pode ajustar; linha do tempo; trilha compartilhada; próprio card de habilidades; avisos de quem viu a figurinha; opção de sair da busca |
| Líder técnico | Início com o copiloto; time e comparação; desempenho do time; desafios individuais e do time; barreiras; maturidade e prontidão; alertas e notificações; avaliação comportamental trimestral; relatório de estágio; prévia do resumo executivo; álbum de talentos |
| RH | Documentos da empresa; aprovação de modelos de cargo e rubricas; prioridades; fornecedores preferidos; maturidade e prontidão; pedidos de revisão |
| Diretoria | Resumo executivo agregado |

## MVP até a batalha (11/12/2026)

**Decisão:** as partes principais do fluxo de dados funcionam no MVP até quarta, 9/12; o restante entra na quinta, se o núcleo estiver estável. A arquitetura final só difere em privacidade: retenção zero na IA ou IA na borda (ver [Arquitetura final](#arquitetura-final-mais-privacidade-ou-ia-na-borda)). A equipe de 2 pessoas constrói com agentes do Claude Code.

**O que "funcional" quer dizer aqui:** cada caixa do fluxo recebe dados reais de um quadro de demonstração e entrega o resultado na tela certa, em forma simples. Qualidade de produção (testes amplos, carga, auditoria de segurança) vem depois. Os dados da demonstração são **fictícios** e precisam aparecer assim na batalha, nunca como resultado de piloto.

**Risco de prazo:** são 5 dias (5 a 9/12) para 2 pessoas, incluindo o diagnóstico do site e a refatoração do banco. Os agentes aceleram a escrita de código, mas não decidem pelo time nem testam a ideia com usuários. Por isso as partes principais vêm primeiro e as extras têm uma ordem definida.

### Cada parte do fluxo, na forma simples do MVP

| Parte | Como funciona no MVP | IA ou código |
|---|---|---|
| Modelos de cargo e rubricas | RH envia documentos e textos; a IA gera modelo e rubrica em formato fixo (JSON); o RH aprova ou edita numa tela | Sonnet 5.5 |
| Conector diário | Lê o quadro do Jira 1 vez por dia e por um botão "sincronizar agora" (útil na demonstração) | código |
| Leitor do bloco | Expressões regulares sobre a descrição do card; bloco fora do formato vira aviso, não erro | código |
| Extrator | Só o texto livre da dificuldade (nota 4 ou 5) | Haiku 5.5 |
| Currículo, autoavaliação, interesses | Telas do liderado; o currículo em PDF vira lista de competências (evidência fraca) | Sonnet 5.5 no currículo |
| Avaliação semestral | Tela do líder com rascunho sugerido pela IA a partir da autoavaliação e dos registros de ajuda | Sonnet 5.5 |
| Desafios | Regra: nota 4 ou 5 repetida na mesma tecnologia (pessoa ou time) | código |
| Necessidades da empresa | Tecnologias de todos os quadros + prioridades do RH | código |
| Trilha e conteúdos | A IA monta até 3 etapas a partir dos desafios, interesses e necessidades; busca conteúdos no catálogo do RH e na web, mandando só o tema | Sonnet 5.5 + busca na web |
| Comprovação | Card novo com a mesma tecnologia e nota menor fecha a etapa; mini projeto ou certificado: a IA confere a prova contra o objetivo da etapa | código + Sonnet 5.5 |
| Maturidade e prontidão | Regras fixas sobre a rubrica e o peso de cada evidência (regra 10); nunca cai por dificuldade | código |
| Alertas | Desafio sem etapa ou etapa sem avanço há X dias | código |
| Copiloto | Perguntas do líder, só com evidências do próprio time; cada resposta com link da origem | Sonnet 5.5 |
| Relatório de estágio e resumo executivo | Rascunho pela IA; o líder revisa; o resumo só mostra grupos com 5 pessoas ou mais | Sonnet 5.5 |
| Card, figurinha e álbum | Gerados das conquistas; busca por competência; aviso ao liderado quando alguém vê | código |
| Base de talentos e saída | Tela de saída com consentimento; sem consentimento, apaga os dados individuais | código |
| Filtro de visibilidade | Uma única função no backend, usada por todas as telas, relatórios e chamadas à IA | código |

### Ajustes no MVP atual

O MVP de hoje tem gráficos de desempenho, avaliação manual para calcular a maturidade, uma aba que compara liderados e, na aba do liderado, o percentual que falta para o próximo nível. Todos estes ajustes entram até a batalha:
- aba do liderado: tirar o percentual e mostrar a progressão sem número (regra 15);
- aba de comparação: só o líder vê; compara competências, sem ordenar do melhor para o pior (regra 24);
- remover as abas Gênero e Faixa etária;
- trocar "média de desempenho" por "competências demonstradas" e mostrar quantas pessoas dominam cada uma;
- trocar a avaliação manual da parte técnica pelas evidências do bloco (regra 7);
- trocar "Avaliações no mês" por "Avaliações semestrais pendentes";
- acrescentar a origem de cada gap, barreiras por categoria, evolução das etapas e alertas.

### Plano de construção com agentes

Cada pessoa conduz uma frente e usa o Claude Code para escrever o código de um módulo por vez, com testes.

| Dia | Frente A (banco, dados e regras) | Frente B (site, desempenho e IA) |
|---|---|---|
| Sáb 5/12 | Retrato do banco atual e comparação com o modelo alvo | Mapa do sistema, linha de base e causa do "só abre sem cache" |
| Dom 6/12 | Migrações do esquema novo, seed de demonstração, troca das consultas antigas | Lentidão; login; filtro de visibilidade; identidade visual (cores, fontes, componentes); quadro de demonstração no Jira |
| Seg 7/12 | Conector do Jira, leitor do bloco, extrator, base de evidências | Painel do líder e barreiras |
| Ter 8/12 | Desafios; maturidade e prontidão | Trilha, conteúdos e etapas |
| Qua 9/12 | Comprovação; progressão do liderado | Copiloto; relatório de estágio |
| Qui 10/12 | **Juntas:** corrigir o núcleo; partes extras na ordem abaixo; ensaiar e gravar o vídeo da demonstração | |

**Partes extras, só com o núcleo estável e nesta ordem:** alertas → entradas do liderado (autoavaliação, interesses, currículo) → avaliação comportamental → modelos de cargo pela IA e configuração do RH → resumo executivo → card, figurinha e álbum → demais. O núcleo da fala (bloco → evidência → desafio → trilha → comprovação → copiloto) vem sempre primeiro.

**Instruções para os agentes** (arquivo CLAUDE.md no repositório do produto):
- copiar o [CONTEXT.md](CONTEXT.md) e as regras de negócio deste arquivo;
- toda tela, relatório e chamada à IA passa pela função de visibilidade;
- testes obrigatórios para as regras que protegem pessoas: dificuldade nunca reduz nível (regra 6), agregados só com 5 ou mais (regra 29), card nunca mostra nota ou dificuldade (regra 25);
- chamadas à IA passam por um único módulo, para trocar de modelo depois sem mexer nos serviços.
- a plataforma não usa emojis em lugar nenhum (telas, notificações, relatórios, respostas da IA); usa texto e ícones de linha;
- cores e fontes seguem a identidade visual: Michroma nos títulos, Belleza nos subtítulos, Poppins no resto; paleta #000303, #090F24, #012873, #E09F7D, #CFD0CE e #FFFFFF.
- o tema da plataforma é o espaço: os liderados orbitam o líder técnico, e cada liderado é uma estrela em formação que só ganha brilho com conquistas; a metáfora nunca compara colegas nem mostra perda (regras 6, 24 e 25);
- ícones de linha do conjunto mais minimalista adotado (Lucide, traço de 1,5 px);
- o desenvolvimento parte do branch dev do repositório do produto.

### Como usar o Claude Code Pro neste plano

- **Para construir o MVP, sim.** O plano Pro permite usar o Claude Code, na sua máquina, para escrever código, rodar testes e revisar. Os agentes do plano acima são isso. O plano Pro tem limites de uso: com duas frentes usando agentes o dia todo, vale distribuir as sessões.
- **Para fazer a plataforma funcionar, não.** O copiloto, a trilha e os relatórios precisam de uma chave de API paga na Claude Console. A Anthropic não permite que um produto use o login ou a assinatura Pro para atender seus usuários: "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users" ([ANTHROPIC, 2026d](https://code.claude.com/docs/en/legal-and-compliance)).
- **O plano Pro não inclui crédito de API.** Os créditos mensais de API vêm só nos planos Max, Ultra e Team; "Free, Pro, and Enterprise plans aren't eligible" ([ANTHROPIC, 2026c](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers)). A compra mínima de crédito na Console é de US$ 5 ([ANTHROPIC, 2026a](https://platform.claude.com/docs/en/about-claude/pricing)).

## Fluxo de dados

![Fluxo de dados do ORBITTA](diagramas/fluxo-de-dados.svg)

Como ler o diagrama:
1. **Entradas.** Cada dado tem um autor: o RH (documentos e prioridades), o liderado (bloco no card, currículo, autoavaliação, interesses e provas), o líder (avaliação semestral e perguntas) e quem sai da empresa (autorização para a base de talentos).
2. **Processamento.**
   - O quadro passa pelo conector, pelo leitor do bloco e, só no texto livre, pela IA. Tudo vira evidência com origem.
   - As regras (desafios, necessidades, maturidade, alertas) são código.
   - A IA entra onde há texto ou julgamento: rubricas, trilha, comprovação de mini projeto, copiloto e relatórios.
3. **Ciclo.** A trilha leva o liderado a aplicar no card ou num mini projeto. A prova volta como evidência, a etapa fecha e a maturidade sobe.
4. **Saídas.** Tudo passa pelo filtro de visibilidade antes de chegar a qualquer pessoa ou à IA.

## Arquitetura

### MVP completo

![Arquitetura do MVP completo do ORBITTA](diagramas/arquitetura-mvp.svg)

Um único backend, com três decisões de economia:
1. **Código onde a regra é fixa, IA só onde há texto ou julgamento.** O leitor do bloco, os desafios, a maturidade e os alertas são regras em código: custo zero e resultado previsível.
2. **O backend filtra antes da IA.** A IA só recebe o necessário para cada pedido; dados de outros times nunca chegam ao modelo.
3. **Serviços gerenciados.** Hospedagem, banco, login e arquivos prontos, sem servidor para administrar.

### Arquitetura final: mais privacidade ou IA na borda

![Arquitetura final do ORBITTA](diagramas/arquitetura-alvo.svg)

O fluxo e os serviços são os mesmos do MVP. Mudam três coisas:
- **Onde a IA roda**, em uma de duas opções:
  - **A. Retenção zero (ZDR):** contrato com a Anthropic em que nada é guardado depois da resposta; é pedido ao time comercial ([ANTHROPIC, 2026b](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention));
  - **B. IA na borda:** um modelo aberto roda dentro da rede da empresa cliente, e os dados pessoais não saem dela. Exige servidor com GPU; a qualidade e o custo precisam de teste.
- **Dados:** várias empresas, cada uma isolada no banco, com chave de criptografia própria e opção de instalar na nuvem do cliente.
- **Controle:** registro de auditoria (quem viu o quê e quando) e revisão externa de segurança e privacidade.

Conectores para Azure DevOps e Trello são extensão: o bloco é o mesmo, só muda o conector.

### Decisões de arquitetura

| Decisão | Escolha | Motivo |
|---|---|---|
| Onde roda a IA | MVP: API da Anthropic (Messages API comum), que não guarda o conteúdo por padrão e não treina com os dados sem permissão expressa ([ANTHROPIC, 2026b](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)). Final: retenção zero ou IA na borda | MVP barato e rápido, com caminho para privacidade total |
| Módulo único de IA | Todas as chamadas à IA passam por um só módulo do backend | Trocar a API pela IA na borda depois sem mexer nos serviços |
| Busca de conteúdos | Ferramenta de busca na web da API, mandando só o tema (ex.: "testes em React"), nunca dados de uma pessoa | A busca na web com filtragem dinâmica usa execução de código, que guarda dados por até 30 dias ([ANTHROPIC, 2026b](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)); custa US$ 10 por 1.000 buscas ([ANTHROPIC, 2026a](https://platform.claude.com/docs/en/about-claude/pricing)) |
| Modelos | Claude Haiku 5.5 (`claude-haiku-5-5`) para extrair texto livre; Claude Sonnet 5.5 (`claude-sonnet-5-5`) para copiloto, relatórios, trilhas e rubricas | O Haiku custa 20 vezes menos por token de entrada; o Sonnet fica para o que exige julgamento |
| Código ou IA | Leitor do bloco em código (regex); IA só para texto livre, copiloto, rubricas, conteúdos e relatórios | Custo zero e resultado previsível no que tem formato fixo |
| Sem processamento em lote | Não usar a Batch API, embora ela dê 50% de desconto | A Batch API guarda os pedidos por 29 dias ([ANTHROPIC, 2026b](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)); com o Haiku, a economia seria de centavos por mês |
| Cache de prompt | Instruções e evidências do time em cache no copiloto | Reduz o custo do copiloto em cerca de 40% no cenário base (seção de viabilidade); o cache não guarda o conteúdo depois que expira ([ANTHROPIC, 2026b](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)) |
| Integração | Jira primeiro; **só leitura** | Permissão mínima; o modelo de descrição é configurado na própria ferramenta |
| Sincronização | Leitura uma vez por dia | Nada no produto exige tempo real; mais simples de manter |
| Armazenamento | Só o que é extraído do bloco, com link para o card | Minimização de dados ([LGPD, art. 6º, III](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)) |
| Copiloto | Só para o líder, restrito ao próprio time | Menos portas para dados escondidos; combina com a proposta |
| Agregados | Mínimo de cinco pessoas por grupo | Evita reidentificação (LGPD, art. 12); o número 5 é regra prática, não exigência legal |
| Saída do liderado | Apaga os dados individuais; mantém agregados anônimos e, com consentimento, o card na base de talentos | LGPD, arts. 8º e 16 |

## Viabilidade técnica e econômica

### Técnica

O MVP é viável para uma equipe de 2 pessoas porque não exige nenhuma peça sem solução pronta:
- a leitura do quadro usa a [API REST do Jira Cloud](https://developer.atlassian.com/cloud/jira/platform/rest/v3/intro/) com uma conta que só tem permissão de leitura (a confirmar na documentação da Atlassian);
- o leitor do bloco é código simples e testável;
- banco, login e hospedagem são serviços gerenciados;
- a IA é chamada por API, sem treinar nem hospedar modelo.

| Risco | Como o desenho reduz |
|---|---|
| Liderados não preenchem o bloco ou preenchem mal (hipótese 1) | Bloco curto, nota de 1 a 5, lista padrão de barreiras; o piloto mede preenchimento e tempo antes de tudo |
| O copiloto afirma algo errado | Toda resposta traz o link da evidência; o líder decide; a IA não calcula maturidade sozinha |
| Vazamento entre times ou empresas | Uma única função de visibilidade, com testes, antes de qualquer tela e da IA; isolamento por empresa no banco (versão final) |
| Prazo de 6 dias para o fluxo completo | Forma simples por parte, agentes por módulo, ordem de corte definida e vídeo da demonstração como plano B |
| Custo de IA fugir do controle | Limite de gasto por empresa, cache de prompt e registro de custo por empresa |
| Dependência de um único fornecedor de IA | O módulo único de IA permite trocar o modelo, inclusive pela IA na borda, sem mexer nos serviços |
| LGPD | Minimização, regras de visibilidade, exclusão na saída, consentimento; a Anthropic atua como operadora dos dados na API ([ANTHROPIC, 2026b](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)) |

### Econômica

**Estimativa, não medição.** Os volumes abaixo são premissas da equipe para dimensionar o custo; o piloto precisa medi-los. Os preços são os oficiais consultados em 5 dez. 2026, em dólar e sem impostos.

Preços usados, por milhão de tokens ([ANTHROPIC, 2026a](https://platform.claude.com/docs/en/about-claude/pricing)):

| Modelo | Entrada | Saída | Leitura do cache |
|---|---|---|---|
| Claude Haiku 5.5 (pedidos de até 100 mil tokens) | US$ 0,10 | US$ 0,50 | US$ 0,01 |
| Claude Sonnet 5.5 | US$ 2,00 | US$ 10,00 | US$ 0,10 (gravar no cache por 5 min: US$ 2,50) |

Premissas por mês (cenário base; o cenário de estresse dobra o tamanho de cada chamada e aumenta o volume):

| Uso | Base | Estresse |
|---|---|---|
| Cards por liderado, todos lidos pelo Haiku | 20 cards, 1.500 tokens de entrada e 200 de saída cada | 40 cards, 3.000 e 400 |
| Perguntas ao copiloto por líder (time de 8 liderados) | 30 perguntas, 15.000 tokens de contexto e 1.000 de resposta | 90 perguntas, 30.000 e 2.000 |
| Relatório de estágio por liderado, a cada 6 meses | 20.000 de entrada e 3.000 de saída | 40.000 e 6.000 |
| Resumo executivo por time | 30.000 e 2.000 | 60.000 e 4.000 |
| Atualização da trilha por liderado | 10.000 e 2.000 | 20.000 e 4.000 |
| Buscas de conteúdo por liderado | 5 buscas | 10 buscas |

Custo de IA por liderado por mês (cálculo: tokens × preço; copiloto dividido pelos 8 liderados do time, sem cache):

| Item | Base | Estresse |
|---|---|---|
| Extração (Haiku) | US$ 0,005 | US$ 0,02 |
| Copiloto (Sonnet) | US$ 0,15 | US$ 0,90 |
| Relatório de estágio (Sonnet) | US$ 0,01 | US$ 0,02 |
| Trilha (Sonnet) | US$ 0,04 | US$ 0,08 |
| Busca de conteúdos (US$ 10 por 1.000 buscas) | US$ 0,05 | US$ 0,10 |
| Resumo executivo (Sonnet) | US$ 0,01 | US$ 0,02 |
| **Total do MVP completo** | **US$ 0,27** | **US$ 1,14** |

Com cache de prompt (10 sessões de perguntas por mês no cenário base), o copiloto cai de US$ 0,15 para cerca de US$ 0,09 por liderado. Os modelos mais novos usam um tokenizador que gera cerca de 30% mais tokens para o mesmo texto ([ANTHROPIC, 2026a](https://platform.claude.com/docs/en/about-claude/pricing)); por isso, as premissas de tokens precisam ser medidas no piloto com a contagem de tokens da API.

Infraestrutura do piloto (preços consultados em 5 dez. 2026):

| Item | Plano | Custo por mês |
|---|---|---|
| Backend web | Render, instância de 512 MB ([RENDER, 2026](https://render.com/pricing)) | US$ 7 |
| Banco, login e arquivos | Supabase Pro ([SUPABASE, 2026](https://supabase.com/pricing)) | US$ 25 |
| Leitura diária do quadro | Tarefa agendada do Render, cobrada por minuto (US$ 0,00016/min) | centavos |
| **Total fixo** | | **≈ US$ 32** |

**Até a batalha:** os planos gratuitos do Render e do Supabase bastam (US$ 0). A IA precisa de crédito comprado na Console (mínimo de US$ 5). Estimativa para testes e demonstração: cerca de 500 chamadas ao Sonnet com 10 mil tokens de entrada e mil de saída custam cerca de US$ 15 (500 × US$ 0,03). Sugestão: comprar US$ 20 a 30 e ativar o limite de gasto, usando o Haiku nos testes automáticos sempre que possível.

**Piloto com 20 estagiários:** cerca de US$ 32 fixos + US$ 5,40 a US$ 22,80 de IA = **US$ 37 a 55 por mês**.

**O que isso significa:**
- O custo variável de IA fica abaixo de US$ 1,20 por liderado por mês, mesmo no estresse.
- O que mais pesa é o custo fixo de infraestrutura, que se dilui com mais liderados.
- O maior custo real do MVP é o tempo da equipe, que ainda não foi estimado.

Na arquitetura final, o custo muda com a opção de privacidade:
- retenção zero: depende de negociação com a Anthropic;
- IA na borda: servidor com GPU por cliente, a orçar;
- mais clientes: por exemplo, instâncias de US$ 25 por mês no Render ([RENDER, 2026](https://render.com/pricing)) e o plano Team do Supabase, a partir de US$ 599 por mês ([SUPABASE, 2026](https://supabase.com/pricing)), só se um cliente exigir os recursos desse plano (a verificar).

Esse orçamento fica para a Rodada 2.

## Hipóteses que o piloto precisa testar

1. Os liderados preenchem o bloco com qualidade e honestidade, em menos de um minuto por card.
2. A IA identifica desafios a partir de tecnologias, nota e texto de forma que o líder concorda.
3. Os liderados concluem e comprovam as etapas fora da sprint.
4. A maturidade calculada concorda com o julgamento do líder e do RH.
5. A empresa paga uma mensalidade por liderado depois do teste gratuito.
6. Os volumes de uso e de tokens ficam perto das premissas de custo acima.

## Modelo de cobrança

Mensalidade por liderado, com teste gratuito de duas sprints, começando pelos estagiários.

## Em aberto (Rodada 2)

- Valor da mensalidade, a partir da pesquisa de preços de soluções comparáveis.
- Custo de pessoal do MVP para a equipe de 2 pessoas.
- Orçamento da arquitetura final (retenção zero ou IA na borda) por porte de cliente.

## Referências

ANTHROPIC. **Pricing**. 2026a. Disponível em: https://platform.claude.com/docs/en/about-claude/pricing. Acesso em: 5 dez. 2026.

ANTHROPIC. **API and data retention**. 2026b. Disponível em: https://platform.claude.com/docs/en/manage-claude/api-and-data-retention. Acesso em: 5 dez. 2026.

ANTHROPIC. **API credits for Max, Ultra, and Team plans**. 2026c. Disponível em: https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers. Acesso em: 5 dez. 2026.

ANTHROPIC. **Legal and compliance**: Claude Code. 2026d. Disponível em: https://code.claude.com/docs/en/legal-and-compliance. Acesso em: 5 dez. 2026.

BRASIL. Lei nº 11.788, de 25 de setembro de 2008. Dispõe sobre o estágio de estudantes. Brasília, DF: Presidência da República, 2008. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2008/lei/l11788.htm. Acesso em: 5 dez. 2026.

BRASIL. Lei nº 13.709, de 14 de agosto de 2018. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm. Acesso em: 5 dez. 2026.

RENDER. **Pricing**. 2026. Disponível em: https://render.com/pricing. Acesso em: 5 dez. 2026.

SUPABASE. **Pricing**. 2026. Disponível em: https://supabase.com/pricing. Acesso em: 5 dez. 2026.
