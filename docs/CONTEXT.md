# ORBITTA

Plataforma de análise do trabalho real que permite ao líder técnico desenvolver seus liderados, principalmente estagiários e profissionais em início de carreira, a partir das tarefas do dia a dia e dentro da forma de entrega do time, sem aumentar a carga de quem lidera.

## Linguagem

### Pessoas

**Líder técnico**:
Pessoa que lidera um time de software, em geral promovida pelo mérito técnico, e que acumula entrega técnica e gestão de pessoas. É quem consulta o copiloto.
_Evitar_: gestor, gerente, chefe

**Liderado**:
Profissional de um time de software cujo desenvolvimento o ORBITTA apoia, com destaque para estagiários e profissionais em início de carreira; é quem escreve o registro de dificuldade.
_Evitar_: subordinado, colaborador, recurso

### Trabalho e diagnóstico

**Registro do card**:
O que o liderado registra sobre um card dentro do ORBITTA, na tela Meus cards: tecnologias usadas, dificuldade, barreira e ajuda. Um registro por card, atualizável durante o desenvolvimento e fechado quando o card é concluído. Do quadro (Jira e similares) o ORBITTA só lê chave, link, título, responsável e status ([ADR 0014](adr/0014-registro-do-card-no-orbitta.md); antes era o bloco ORBITTA na descrição do card).
_Evitar_: bloco ORBITTA, formulário, avaliação, nota

**Registro de dificuldade**:
A dificuldade do registro do card, informada pelo próprio liderado durante o desenvolvimento: nota de 1 a 5, atualizável, com texto curto opcional (sugerido quando a nota for 4 ou 5). Alimenta as trilhas e nunca reduz a prontidão do liderado.
_Evitar_: parecer, feedback, avaliação

**Desafio individual**:
Dificuldade que se repete nos registros de um mesmo liderado; alimenta a trilha dessa pessoa. É superado quando um card comprova ([ADR 0011](adr/0011-barreira-e-obstaculo-externo.md); antes chamado barreira).
_Evitar_: lacuna, gap, ponto fraco, barreira

**Desafio do time**:
Dificuldade que se repete nos registros de vários liderados do mesmo time; justifica uma trilha compartilhada pelo grupo.
_Evitar_: problema do time, gargalo

**Barreira**:
Obstáculo causado pela empresa ou pela infraestrutura, não pelo liderado, registrado pelo liderado no registro do card, numa lista padrão: nenhuma, rede ou infraestrutura, acesso ou permissão, ambiente ou ferramenta fora do ar, dependência de outro time, cliente ou fornecedor, outro (texto livre). Não indica necessidade de aprendizagem; quem resolve é a empresa ([ADR 0011](adr/0011-barreira-e-obstaculo-externo.md); antes chamada impedimento externo).
_Evitar_: impedimento externo, bloqueio, dificuldade

**Resumo executivo**:
Relatório que o copiloto gera para os superiores do líder técnico, apenas com dados agregados por time: etapas comprovadas, barreiras do time superadas, contagem de liderados por maturidade, impedimentos externos por categoria com o tempo de cards travados, e rotatividade do time antes e depois do ORBITTA. Nunca identifica pessoas, nem por nome nem por código. O líder técnico recebe uma prévia dois dias antes do envio mensal e também pode enviá-lo quando quiser.

**Alerta de desenvolvimento parado**:
Aviso ao líder técnico quando uma barreira de um liderado fica sem trilha ou sem avanço por muito tempo. Substitui qualquer previsão de demissão.
_Evitar_: risco de saída, previsão de turnover
_Evitar_: relatório de desempenho, ranking

**Copiloto**:
Assistente de IA, usado só pelo líder técnico, que responde a perguntas sobre os liderados do próprio time a partir das evidências extraídas do board, respeitando as mesmas regras de visibilidade das telas.
_Evitar_: chatbot, assistente de RH

### Carreira

**Modelo de cargo**:
Descrição das competências técnicas e comportamentais esperadas de um cargo e nível. É gerada automaticamente a partir da missão, dos valores e dos documentos da empresa, completada com referências públicas (CBO, SFIA), e só passa a valer depois que o RH aprova.
_Evitar_: perfil ideal, descrição de vaga

**Progressão de carreira**:
Sequência de modelos de cargo que mostra ao liderado os próximos níveis possíveis, as competências que ele já demonstrou e as trilhas que faltam, sem exibir a prontidão em número.
_Evitar_: plano de carreira genérico, PDI

**Rubrica**:
Tabela que descreve, para cada competência do modelo de cargo, o que a pessoa faz em cada nível de maturidade, em ações observáveis que uma evidência pode confirmar. Gerada pela IA e aprovada pelo RH junto com o modelo de cargo.
_Evitar_: escala básico/intermediário/avançado, critério subjetivo

**Maturidade**:
Nível atual do liderado numa escala de M1 a M4, combinando competências técnicas e comportamentais em relação ao modelo de cargo. A parte técnica vem só de evidências (cards, etapas comprovadas, currículo, autoavaliação), sem avaliação manual do líder. Visível só ao líder técnico e ao RH; o liderado a recebe se pedir.
_Evitar_: senioridade, nota geral

**Avaliação comportamental trimestral**:
Avaliação das competências comportamentais do liderado feita pelo líder técnico uma vez por trimestre, no ciclo de avaliação, apoiada pela IA com as respostas da autoavaliação em situações e os registros de ajuda. Para estagiários, o relatório de atividades exigido pela Lei do Estágio continua semestral e junta os dois ciclos do semestre, para o líder revisar ([ADR 0015](adr/0015-ciclo-trimestral-e-area-do-lider.md)).

**Ciclo de avaliação**:
Período trimestral em que o liderado faz a autoavaliação e o líder técnico faz a avaliação comportamental. O primeiro se chama "inicial"; ao concluir, o próximo fica agendado para 3 meses depois.

**Notificação**:
Aviso dentro da plataforma, no sino do cabeçalho, para a própria pessoa: ciclo aberto, autoavaliação concluída, avaliação pendente, alerta de desenvolvimento parado. Sem e-mail no MVP.
_Evitar_: avaliação de desempenho anual, feedback 360

**Prontidão para o próximo nível**:
Percentual que compara o liderado com o modelo de cargo do nível seguinte, calculado a partir do currículo, das competências demonstradas em cards concluídos, das trilhas concluídas e da autoavaliação guiada. Só sobe com evidências; dificuldades nunca a reduzem. Visível ao líder técnico e ao RH; o liderado recebe o número se pedir. Indica, mas não decide, promoção.
_Evitar_: nota de desempenho, aderência ao cargo, score

**Card de habilidades**:
Perfil interno do liderado que mostra só conquistas (competências demonstradas, trilhas concluídas, barreiras superadas), enviado pelo líder técnico ou pelo RH para promoção, novos projetos ou mentoria dentro da empresa, e que outros líderes podem encontrar ao buscar uma competência. Não sai da empresa e nunca mostra maturidade, prontidão, registros de dificuldade nem barreiras não superadas. O liderado é avisado quando um líder o vê ou guarda e pode sair da busca.
_Evitar_: currículo, portfólio público

**Figurinha**:
Versão resumida do card de habilidades (foto e três competências de destaque) que circula entre os líderes; ao ser aberta, mostra o card completo.
_Evitar_: ficha, perfil de RH

**Álbum de talentos**:
Conjunto das figurinhas da empresa, usado pelos líderes para reconhecer conquistas e procurar quem já comprovou uma competência.
_Evitar_: banco de talentos, marketplace de pessoas

**Base de talentos**:
Cards de habilidades de ex-colaboradores que autorizaram, na saída, ser lembrados para futuras vagas na mesma empresa. Guarda só conquistas e contato; o consentimento pode ser revogado a qualquer momento. Nunca é compartilhada com outras empresas.
_Evitar_: banco de currículos, base compartilhada

**Autoavaliação guiada**:
Questionário curto, com perguntas concretas tiradas do modelo de cargo, que o liderado responde ao entrar na empresa e depois a cada trimestre.
_Evitar_: autoavaliação livre, nota de 1 a 5 por área

### Aprendizagem

**Trilha**:
Sequência de conteúdos (cursos, certificações, vídeos) que une o que o liderado quer desenvolver (declarado na autoavaliação ou no perfil) ao que beneficia a empresa (lido nos quadros de todos os projetos e nas prioridades declaradas pelo RH), sem ficar presa ao projeto atual nem ao cargo. Montada pela IA com conteúdos públicos, priorizando fornecedores marcados pelo RH (instituições de ensino parceiras, cursos que a empresa já paga). Feita fora da sprint, sem depender de aulas dadas por outras pessoas. Organizada em etapas, com no máximo três ativas; um interesse do liderado sem necessidade correspondente da empresa pode ocupar uma delas, com prioridade menor. Entra em vigor sem aprovação do líder; o liderado pode ajustá-la ou pedir alteração. Não vira card nem demanda da sprint.
_Evitar_: tarefa de estudo, demanda de aprendizagem, PDI, lista de cursos

**Etapa**:
Unidade da trilha com um único objetivo e quatro passos: entender (um conteúdo, no trecho certo), praticar, aplicar (num card real ou, se o projeto não usa a tecnologia, num mini projeto ou certificação) e comprovar. Só termina quando comprovada.
_Evitar_: módulo, curso
