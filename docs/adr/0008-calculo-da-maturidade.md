# Cálculo da maturidade: força das evidências, volume e o nível dado pelo líder

A regra 10 e o RF12 dizem o que o cálculo não pode fazer (a dificuldade não reduz nível, a autoavaliação sozinha não sobe nível, competência sem oportunidade fica "não observada", pouca evidência fica "em formação"), mas não dizem como chegar a um nível. Escolhemos, em `supabase/functions/_shared/dominio/maturidade.ts`:

- **Força por origem** (regra 10.3): etapa comprovada 4; mini projeto, certificação e avaliação do líder 3; card, currículo e ajuda 2; autoavaliação 1.
- **Por competência:** sem evidência, "não observada"; só autoavaliação, ou soma das forças abaixo de 3, "em formação"; senão "demonstrada". O nível é o maior entre o nível dado pelo líder (avaliação comportamental) e o nível pelo volume de evidências (soma 3 = M1, 6 = M2, 12 = M3, 20 = M4). Na prática, 2 cards com a tecnologia demonstram a competência em M1 e 3 cards, em M2.
- **A dificuldade não entra no cálculo.** Ela alimenta só as barreiras e a trilha. Como o nível vem de uma soma que só cresce e de um máximo, nenhum card novo reduz nível.
- **Nível geral** (e os níveis técnico e comportamental): o maior nível em que ao menos 60% do peso das competências observadas está. **Prontidão**: a parte do peso das competências observadas que já está no nível seguinte.
- **Ligação card e competência:** cada tecnologia do bloco tem palavras no catálogo `tecnologias`; a competência ligada é a mais específica que as cita (nome da competência, depois especialização, depois categoria). Tecnologia sem competência no modelo vira evidência só da tecnologia: conta para barreiras e trilha, não para o nível.

Alternativa descartada: derivar o nível de cada card pela dificuldade (nota baixa = nível alto). Ela faria a dificuldade pesar no nível, contra a regra 6.

Os limites (3, 6, 12, 20 e 60%) são parâmetros da proposta, para a equipe calibrar com os dados do piloto. Decidido em 2026-12-08, na implementação dos fluxos 4 e 5.
