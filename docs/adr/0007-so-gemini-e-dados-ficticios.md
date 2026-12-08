# Só o Gemini gratuito, com todos os dados fictícios e sem trava de dados pessoais

Substitui o [ADR 0006](0006-ia-gratuita-no-mvp.md).

O MVP usa só o plano gratuito da API do Gemini em todas as funções com IA, inclusive as que enviam dados de liderados (extrator do bloco, copiloto, avaliação comportamental, trilhas, relatórios): `gemini-3.8-flash` para julgamento e `gemini-3.5-flash-lite` para extração. A Anthropic não é usada em nada: o adaptador do Claude, o segredo `IA_FORNECEDOR` e a trava `contemDadosPessoais` saíram do módulo de IA.

O ADR 0006 bloqueava, no plano gratuito, os pedidos com dados de pessoas, porque o Google usa o conteúdo enviado para melhorar os produtos. A equipe decidiu que todas as integrações do MVP usam dados fictícios (empresa, documentos, pessoas, quadro do Jira), então não há dado pessoal real a proteger e a trava só impedia o copiloto e as demais funções de rodar sem custo.

Consequência: nenhum dado real de pessoa pode entrar no ORBITTA enquanto esta decisão valer. Antes de usar dados reais de uma empresa, revisar esta decisão e voltar a um fornecedor que não treine com os dados, com a trava de volta no módulo de IA.

Decidido em 2026-12-08 pela equipe.
