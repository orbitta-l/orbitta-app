# O registro do card é feito no ORBITTA, não na descrição do card

Substitui a [ADR 0001](0001-bloco-de-texto-na-descricao.md). O liderado deixa de escrever um bloco de texto na descrição do card. Tecnologias, dificuldade, barreira e ajuda passam a ser registradas por ele dentro do ORBITTA, na tela **Meus cards**, num fluxo guiado de uma pergunta por vez, em até um minuto por card. O termo do [CONTEXT.md](../CONTEXT.md) passa a ser **Registro do card**.

O Jira continua só com leitura e passa a fornecer apenas chave, link, título, responsável e status de cada card. O status vem do `statusCategory` do Jira (a fazer, em andamento, concluído), o que serve para qualquer fluxo de colunas do time. A Autoavaliação guiada (RF07) não muda.

Escolhemos assim porque o bloco dependia de texto livre bem formatado: cards sem bloco, linhas faltando e notas escritas por extenso viravam avisos e trabalho para o líder ("blocos para ajustar"), e o liderado precisava lembrar o formato. No ORBITTA as respostas já chegam no formato certo (chips do catálogo de tecnologias, nota de 1 a 5, lista padrão de barreiras, nomes do time para a ajuda), sem leitor de texto nem avisos, e a tela pode explicar o que cada coisa significa no momento da resposta, como a diferença entre barreira e desafio ([ADR 0011](0011-barreira-e-obstaculo-externo.md)).

**O que se perde.** O diferencial "sem campo novo, em qualquer ferramenta de quadro" passa a valer para o quadro (nada muda no Jira, só leitura), mas o liderado abre o ORBITTA para registrar. Outros conectores (Azure DevOps, Trello) só precisam fornecer os mesmos cinco dados do card.

**Consequências.**
- Banco: `registros_bloco` vira `registros_card`, um registro por card e pessoa, atualizável (`atualizado_em`); saem `bloco_encontrado`, `bloco_valido`, `avisos` e `prioridade`; entram `ajudas` e o período da barreira (`impedimento_desde`, `impedimento_ate`). `cards` ganha `titulo`, `status` e `concluido_em`.
- A escrita do liderado passa só pela Edge Function `registrar-card`, que confere se o card é dele; o RLS não libera insert direto.
- A sincronização grava título, status, responsável e data de conclusão, e não lê mais a descrição. O leitor do bloco (RF04) sai do código, com os seus testes e os avisos de "fora do formato".
- O tempo travado de uma barreira (RF15) passa a ser medido da marcação da barreira até ela voltar para "nenhuma" ou o card ser concluído.
- A regra 6 continua: dificuldade nunca reduz maturidade nem prontidão; o texto da dificuldade vai só para o extrator (RF05) e não é guardado.
- O seed da demonstração traz os registros prontos; o quadro do Jira fica sem blocos.

Decidido em 2026-12-09.
