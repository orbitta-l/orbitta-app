# Modelo de cargo em duas camadas: escada de carreira e perfil técnico

Até aqui, cada cargo tinha um modelo próprio, gerado pela IA de uma vez (competências técnicas e comportamentais juntas). Isso não separa duas perguntas diferentes: o que se espera de alguém em cada degrau da carreira (comportamento, autonomia, liderança) e o que a pessoa domina na área dela (Desenvolvimento Web, IA, segurança). Um Especialista I em Web e um Especialista I em IA têm o mesmo peso em Liderança e competências técnicas diferentes.

Decidimos:

- **Camada 1, escada de carreira.** Os degraus (Estagiário, Dev I, Dev II, Especialista I, Especialista II) e, para cada degrau, o peso (1 a 4) e o nível esperado (M1 a M4) dos 12 comportamentos da SFIA 9. A rubrica de cada comportamento é uma régua única para a escada inteira: M1 = SFIA 1 e 2, M2 = SFIA 3, M3 = SFIA 4, M4 = SFIA 5 em diante. O degrau muda o peso e o nível esperado, não o texto da régua. Cada degrau tem também o nível técnico esperado.
- **Camada 2, perfil técnico.** Uma categoria inteira do catálogo (ex.: Desenvolvimento Web, com as 8 competências de Frontend e Backend), com peso (1 a 4) e rubrica M1 a M4 de cada competência. Um perfil marcado como **base comum** (ex.: Engenharia de Software) entra em todos os cargos.
- **Composição.** Ao aprovar uma camada, `compor_modelos()` monta o modelo aprovado de cada combinação degrau e perfil ("Dev II em Desenvolvimento Web") nas tabelas que já existiam (`modelos_cargo`, `modelo_competencias`, `rubricas`), mais um modelo por degrau só com a base comum. Autoavaliação, avaliação comportamental e maturidade continuam lendo o modelo aprovado, sem mudança. O liderado tem um cargo (degrau) e um perfil técnico (`pessoas.categoria_id`).
- **A IA gera as duas camadas com fonte.** Os cargos que o RH já cadastrou são fixos (nome e ordem); a IA só acrescenta os degraus que faltam, marcados como sugestão (`cargos.criado_por = 'ia'`) até o RH aprovar a escada. Todo degrau e toda competência citam uma fonte real (documento da empresa, CBO ou SFIA); o que vem sem fonte é descartado. A tela mostra as fontes que a IA vai ler e o modelo que responde, e cada rascunho guarda o modelo usado (`modelo_ia`).
- **Peso de 1 a 4** (antes 1 a 3), para separar "essencial no degrau" (4) de "muito importante" (3).
- **Nomes das competências.** Ficam como estão no banco; a escada usa os 12 comportamentos SFIA como competências comportamentais da categoria "Comportamentais".

O cálculo da maturidade (ADR 0008) não muda: só as competências observadas contam, então um perfil com mais competências não atrasa a subida de nível.

Alternativas descartadas: perfil técnico por especialização (Frontend Web) em vez da categoria inteira, porque deixaria de fora metade do trabalho de quem atua nas duas pontas; e manter o modelo por cargo com a IA gerando tudo junto, porque repetiria os pesos comportamentais em cada cargo e não deixaria trocar o perfil sem refazer o modelo.

Pendente com a equipe: se o líder técnico só consulta o modelo ou também propõe ajustes ao RH. Por ora, o líder lê a escada, os perfis e os modelos (RLS da empresa); só o RH edita e aprova.

Decidido em 2026-12-08.
