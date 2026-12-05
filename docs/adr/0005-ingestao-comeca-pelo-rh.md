# A ingestão de dados começa pelo RH, com modelos de cargo de fontes verificáveis

Antes de qualquer liderado, o RH envia os documentos da empresa (missão, valores, descrições de cargo, plano de carreira). A plataforma lê os documentos e propõe missão, valores e os cargos reais, cada um ligado a uma ocupação da CBO; o RH confirma. A IA gera o modelo de cargo e a rubrica escolhendo competências só entre os documentos do RH e uma lista de referências públicas (CBO e SFIA) guardada no banco; cada competência guarda a fonte, e a validação rejeita qualquer competência sem fonte existente. O RH edita o modelo na plataforma, em cards de competência, mudando o peso de cada uma (1 a 3), e o modelo só vale depois que o RH aprova. O peso pondera a prontidão para o próximo nível, sem transformar falta de evidência em nota baixa.

Escolhemos começar pelo RH porque maturidade, autoavaliação e trilha dependem do modelo de cargo: sem ele, não há rubrica para comparar. A lista de referências no banco evita que a IA invente competências de memória. O custo é trazer RF11 e RF26 das partes extras para o núcleo do MVP; o tempo sai do currículo (RF09) e dos extras de talentos.

Decidido em 2026-12-05 ([plano-implementacao.md](../plano-implementacao.md), seção 3).
