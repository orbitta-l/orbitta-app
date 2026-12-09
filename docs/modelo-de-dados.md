# Modelo de dados alvo (Supabase / PostgreSQL)

O banco atual segue um MER antigo. Este documento descreve o **modelo alvo** e o **plano de migração**. Requisitos citados como RFxx estão no [PRD](PRD.md).

## Plano de migração

Siga em ordem; cada passo termina no critério indicado.

1. **Retrato do banco atual.** Exporte o esquema (`supabase db dump --schema-only` ou consulta ao `information_schema`) e escreva `docs/mer-atual.md`: tabelas, colunas, chaves, políticas RLS, funções e gatilhos. *Pronto quando* toda tabela do esquema `public` estiver listada, com quantidade de linhas.
2. **Tabela de diferenças.** Em `docs/mer-atual.md`, compare cada tabela atual com o alvo: manter, renomear, transformar, criar ou descartar. Para cada tabela que o código usa, liste os arquivos que a consultam. *Pronto quando* nenhuma tabela atual ficar sem destino e nenhuma tabela alvo ficar sem origem ou marcação "nova".
3. **Decisão da equipe** (PRD, Decisões pendentes, item 7). Proposta: como a demonstração usa dados fictícios, criar o esquema novo por migrações limpas e recriar os dados com um script de seed, guardando um dump do banco antigo antes. Migrar dados só se houver dados reais que a equipe queira manter.
4. **Migrações.** Uma migração por domínio (seções abaixo), em `supabase/migrations/`, cada uma aplicável num banco vazio. *Pronto quando* `supabase db reset` (ou equivalente) recriar tudo sem erro.
5. **Seed de demonstração.** Script que gera os dados da seção 7 do PRD. *Pronto quando* o roteiro da demonstração (PRD, seção 8) puder ser seguido só com o seed e o quadro do Jira.
6. **Atualizar o código.** Troque as consultas antigas pelas novas, arquivo por arquivo, usando a lista do passo 2. *Pronto quando* uma busca no código não encontrar nenhum nome de tabela antiga.

## Diagrama (relações principais)

```mermaid
erDiagram
  empresas ||--o{ areas : tem
  areas ||--o{ times : tem
  empresas ||--o{ pessoas : emprega
  times ||--o{ membros_time : tem
  pessoas ||--o{ membros_time : participa
  times ||--o{ cards : quadro
  cards ||--o{ registros_bloco : "bloco lido"
  pessoas ||--o{ registros_bloco : escreve
  registros_bloco ||--o{ registro_tecnologias : cita
  tecnologias ||--o{ registro_tecnologias : ""
  registros_bloco ||--o{ ajudas : registra
  pessoas ||--o{ evidencias : tem
  competencias ||--o{ evidencias : comprova
  cargos ||--o{ modelos_cargo : versoes
  modelos_cargo ||--o{ rubricas : tem
  competencias ||--o{ rubricas : descreve
  pessoas ||--o{ barreiras : enfrenta
  pessoas ||--o{ trilhas : segue
  trilhas ||--o{ etapas : tem
  etapas ||--o{ comprovacoes : fecha
  etapas }o--o| barreiras : resolve
  etapas }o--o| conteudos : usa
  pessoas ||--o{ maturidade_calculos : "nível"
  pessoas ||--o{ consentimentos : concede
```

## Tabelas

Toda tabela tem `id uuid` (chave), `empresa_id uuid` (exceto `empresas` e `tecnologias`), `criado_em timestamptz`. Abaixo, só as demais colunas.

### Organização e acesso

| Tabela | Colunas | Notas |
|---|---|---|
| `empresas` | nome | |
| `areas` | nome | Soma de times pequenos no resumo executivo |
| `times` | area_id, nome, ferramenta (`jira`), projeto_externo | Um quadro por time |
| `pessoas` | auth_user_id, nome, email, foto_path (caminho `{empresa}/{pessoa}.webp` no bucket privado `fotos-perfil`: toda a empresa lê, só a própria pessoa grava; migração `20261210000000`), vinculo (`estagiario`, `efetivo`), cargo_id, entrou_em, saiu_em, visivel_na_busca (bool) | `saiu_em` dispara RF31 |
| `perfis` | pessoa_id, perfil (`liderado`, `lider`, `rh`, `diretoria`) | Uma pessoa pode ter vários |
| `membros_time` | time_id, pessoa_id, papel (`liderado`, `lider`) | Base da visibilidade "time" |

### Quadro e evidências

| Tabela | Colunas | Notas |
|---|---|---|
| `cards` | time_id, chave_externa, url, responsavel_id, atualizado_na_origem | Só chave e link; sem título nem descrição |
| `registros_bloco` | card_id, pessoa_id, prioridade, dificuldade (1–5), tema_dificuldade, impedimento, impedimento_outro, bloco_valido, avisos (text[]), lido_em | `tema_dificuldade` vem do extrator (RF05); texto bruto não é guardado. `impedimento` guarda a barreira, obstáculo de fora do time ([ADR 0011](adr/0011-barreira-e-obstaculo-externo.md)) |
| `tecnologias` | nome, apelidos (text[]) | Global; normaliza "reactjs" → "React" |
| `registro_tecnologias` | registro_id, tecnologia_id | |
| `ajudas` | registro_id, ajudou_id, recebeu_id | Evidência positiva para `ajudou_id` |
| `sincronizacoes` | time_id, inicio, fim, cards_lidos, erros (jsonb) | RF03 |
| `evidencias` | pessoa_id, competencia_id, tipo (`card`, `etapa`, `mini_projeto`, `certificacao`, `curriculo`, `autoavaliacao`, `ajuda`, `avaliacao_comportamental`), forca (1–4), origem_tipo, origem_id, url_origem | RF06; força segue a regra 10.3 |

### Carreira

| Tabela | Colunas | Notas |
|---|---|---|
| `competencias` | nome, tipo (`tecnica`, `comportamental`), especializacao_id, descricao, rubrica (M1 a M4) | A rubrica é a régua de referência da competência, usada na autoavaliação técnica; o perfil técnico aprovado pode ter a própria |
| `catalogo_base` | tipo, categoria, especializacao, competencia, descricao, rubrica | Catálogo global de partida: 7 categorias técnicas, 15 especializações, 54 competências (migração `20261209150000_catalogo_tecnico_completo.sql`), mais as comportamentais |
| `cargos` | nome, nivel_ordem, criado_por (`rh`, `ia`) | Degraus da escada. Ex.: Estagiário (1), Dev I (2); `ia` = sugestão até a escada ser aprovada |
| `escadas` | versao, status, gerado_por_ia, modelo_ia, resumo | Camada 1 do modelo de cargo ([ADR 0009](adr/0009-escada-e-perfis-tecnicos.md)) |
| `escada_degraus` | escada_id, cargo_id, sfia_nivel, nivel_tecnico_esperado, justificativa, fontes | |
| `escada_comportamentos` | escada_id, competencia_id, codigo_sfia, rubrica (jsonb M1–M4) | Régua única da escada |
| `escada_pesos` | escada_id, cargo_id, competencia_id, peso (1–4), nivel_esperado | Grade degrau x comportamento |
| `perfis_tecnicos` | categoria_id, versao, status, comum, modelo_ia | Camada 2: uma categoria inteira; `comum` entra em todos os cargos |
| `perfil_competencias` | perfil_id, competencia_id, peso (1–4), fontes, rubrica (jsonb) | |
| `modelos_cargo` | cargo_id, categoria_id, versao, status (`rascunho`, `aprovado`), gerado_por_ia, chave_composicao, modelo_ia, aprovado_por, aprovado_em | RF11; só `aprovado` entra nos cálculos. Um por degrau e perfil, montado por `compor_modelos()` |
| `rubricas` | modelo_cargo_id, competencia_id, nivel (`M1`–`M4`), acao_observavel | |
| `documentos_rh` | titulo, arquivo_path, tipo (`missao`, `valores`, `cargos`, `outro`) | Supabase Storage |
| `autoavaliacoes` | pessoa_id, ciclo, respostas (jsonb: `[{competencia_id, nivel}]`, nivel null = "não conheço"; só técnicas) | RF07 |
| `interesses` | pessoa_id, competencia_id, tema_livre | RF08 |
| `curriculos` | pessoa_id, arquivo_path, competencias_extraidas (jsonb) | RF09 |
| `avaliacoes_comportamentais` | pessoa_id, lider_id, ciclo, rascunho_ia, notas (jsonb), status (`pendente`, `concluida`), concluida_em | RF10 |
| `maturidade_calculos` | pessoa_id, modelo_cargo_id, nivel (`em_formacao`, `M1`–`M4`), prontidao_pct, por_competencia (jsonb com evidências) | RF12; histórico, o mais recente vale |
| `pedidos_revisao` | pessoa_id, objeto, motivo, status, resposta, respondido_por | RF27 |

### Diagnóstico e trilha

| Tabela | Colunas | Notas |
|---|---|---|
| `barreiras` | escopo (`individual`, `time`), pessoa_id, time_id, tecnologia_id, status (`aberta`, `superada`), detectada_em, superada_em | RF14. Guarda os desafios; o nome da tabela muda para `desafios` depois da demonstração ([ADR 0011](adr/0011-barreira-e-obstaculo-externo.md)) |
| `necessidades` | competencia_id, fonte (`quadros`, `rh`), peso | RF16 |
| `alertas` | pessoa_id, time_id, tipo, motivo, resolvido_em | RF17 |
| `fornecedores` | nome, url_base, preferido | RF26 (ainda não criada: o fornecedor preferido é a coluna `preferido` de `conteudos`) |
| `conteudos` | empresa_id (nulo = catálogo base), tecnologia, titulo, fornecedor, url, tipo (`documentacao`, `curso`, `video`, `artigo`, `certificacao`, `exercicio`), trecho, duracao_min, preferido | Catálogo base com documentação oficial; o RH acrescenta os da empresa. Leitura: catálogo base e a própria empresa; escrita: RH |
| `trilhas` | pessoa_id (único), atualizada_em | RF18. `compartilhada_barreira_id` (RF21) fica para depois |
| `etapas` | trilha_id, pessoa_id, tecnologia, objetivo, competencia_id, barreira_id, origem (`barreira`, `necessidade`, `interesse`), prioridade, status (`ativa`, `comprovada`, `pausada`, `ajuste_pedido`), passo (`entender`, `praticar`, `aplicar`, `comprovar`), passos (texto de cada passo), motivo (por que esta etapa, ligado aos dados da pessoa), conteudo_id, ajuste_motivo, ultimo_avanco_em, comprovada_em | No máximo 3 entre `ativa` e `ajuste_pedido` por pessoa (gatilho `limitar_etapas_ativas`) |
| `etapa_conteudos` | etapa_id, pessoa_id, conteudo_id, passo (`entender`, `praticar`, `aplicar`), ordem, foco, inicio_seg | Materiais de cada passo (vídeo, documentação, artigo, exercício), com o trecho certo para a pessoa e o segundo em que o vídeo começa. Etapa sem materiais mostra só `conteudo_id` |
| `comprovacoes` | etapa_id, pessoa_id, tipo (`card`, `mini_projeto`, `certificacao`), card_id, url_prova, parecer_ia, status | RF20. Hoje só `card`, gravada na sincronização |

Trilha, etapas, materiais e comprovações são lidos por `pode_ver(pessoa, 'trilha')` (a própria pessoa e o líder do time) e escritos só pelo papel de serviço (Edge Functions `trilha`, `registrar-card` e `sincronizar-jira`, e o seed da demonstração). Migrações: `20261209120000_trilha_e_comprovacao.sql` e `20261209230000_materiais_da_etapa.sql`.

### Relatórios, talentos e operação

| Tabela | Colunas | Notas |
|---|---|---|
| `relatorios` | tipo (`estagio`, `resumo_executivo`), pessoa_id, time_id, area_id, periodo, conteudo, status (`rascunho`, `revisado`, `enviado`), revisado_por | RF25, RF28 |
| `visualizacoes_figurinha` | pessoa_vista_id, lider_id, acao (`viu`, `guardou`) | RF30 |
| `consentimentos` | pessoa_id, finalidade, concedido_em, revogado_em | RF31 |
| `base_talentos` | nome, contato, card_snapshot (jsonb), consentimento_id | Só conquistas; apagar ao revogar |
| `uso_ia` | funcionalidade, modelo, tokens_entrada, tokens_saida, custo_usd | RF32; sem conteúdo pessoal |

O card de habilidades é uma **view** (`card_habilidades`) sobre evidências, etapas comprovadas e desafios superados (tabela `barreiras`), sem colunas de maturidade, prontidão ou dificuldade.

## RLS e visibilidade

- RLS ligada em todas as tabelas, com política base `empresa_id = empresa_atual()`, em que `empresa_atual()` lê a empresa da pessoa logada.
- Funções auxiliares `sou_lider_de(pessoa_id)`, `tenho_perfil(perfil)` para as políticas de leitura por perfil.
- A matriz do PRD (seção 3) fica na função de visibilidade do backend; o RLS é a segunda proteção, não a única.
- Políticas com subconsulta por linha deixam as telas lentas: use funções `security definer` estáveis e índices nas colunas usadas (ver [diagnostico.md](diagnostico.md)).

## Índices mínimos

Toda chave estrangeira; `registros_bloco (pessoa_id, lido_em)`; `evidencias (pessoa_id, competencia_id)`; `etapas (trilha_id, status)`; `barreiras (time_id, status)`; `membros_time (pessoa_id)`; `cards (time_id, chave_externa)` único.
