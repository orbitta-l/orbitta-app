# IA do MVP no plano gratuito do Gemini, só para conteúdo sem dados de pessoas

Substituído pelo [ADR 0007](0007-so-gemini-e-dados-ficticios.md) em 2026-12-08: só o Gemini, todos os dados fictícios, sem a trava de dados pessoais.

No MVP, o módulo único de IA usa o plano gratuito da API do Gemini (Google): `gemini-3.8-flash` para julgamento (leitura dos documentos do RH, geração dos modelos de cargo) e `gemini-3.5-flash-lite` para extração de texto livre. O fornecedor é escolhido pelo segredo `IA_FORNECEDOR`; o adaptador da Anthropic (Claude Sonnet 5.5 e Haiku 5.5) continua pronto e é ativado com `IA_FORNECEDOR=anthropic`, sem mudar as Edge Functions.

Escolhemos o plano gratuito para não ter custo de API antes da batalha. O preço é a privacidade: nos termos do Gemini API, o conteúdo enviado no plano gratuito é usado pelo Google para melhorar os produtos e pode ser lido por pessoas, e os termos pedem para não enviar dados confidenciais ou pessoais. Por isso:

- cada pedido à IA declara `contemDadosPessoais`; o módulo recusa esses pedidos quando o fornecedor ativo usa os dados para treino;
- os fluxos de hoje (leitura de documentos e geração de modelos) só enviam documentos da empresa e referências públicas. A tela não mostra aviso sobre isso, porque o MVP tem o visual do produto final; a demonstração usa documentos fictícios;
- funções que enviam dados de liderados (extrator do bloco, copiloto, avaliação comportamental, relatórios) só funcionam com um fornecedor pago que não treina com os dados.

Revisar esta decisão antes de usar dados reais de uma empresa ou ligar qualquer função com dados de pessoas.

Decidido em 2026-12-05 (fonte dos termos: https://ai.google.dev/gemini-api/terms).
