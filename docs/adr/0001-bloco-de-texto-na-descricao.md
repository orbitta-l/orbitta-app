# Bloco de texto na descrição do card em vez de campos customizados

**Substituída pela [ADR 0014](0014-registro-do-card-no-orbitta.md) em 2026-12-09:** o registro passou a ser feito no ORBITTA.

O registro do liderado é um bloco ORBITTA, texto formatado na descrição do card, e não um conjunto de campos customizados. Assim o produto funciona em qualquer ferramenta de quadro (Jira, Azure DevOps, Trello) sem pedir permissão de administrador para criar campos e com acesso só de leitura. Aceitamos o custo de depender de formato: o leitor do bloco precisa tolerar variações de escrita, e um bloco mal preenchido gera evidência fraca, o que o piloto mede (hipótese 1).

Decidido em 2026-12-03 ([solucao.md](../solucao.md), regras 1 a 5).
