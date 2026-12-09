# Plano: modo escuro em todas as telas, foto de perfil e Início do liderado com trilha espacial

> Branch `frente-liderado/trilha-joana-e-painel`, ainda sem commit. Commit só quando a usuária pedir.

## Contexto

A usuária pediu três coisas, em 9/12:

1. **Modo escuro em todas as telas.**
   - **Decidido:** no primeiro acesso o tema segue o sistema. Um botão na barra lateral troca o tema, e a escolha fica salva.
   - **Situação hoje:**
     - O `next-themes` está instalado, mas não é usado; só o `sonner` lê `useTheme`.
     - `tailwind.config.ts` usa `darkMode: ["class"]`.
     - O `.dark` de [src/index.css](../src/index.css) pinta `primary`, `muted`, `border` e `muted-foreground` de cobre e branco. Com isso, `text-primary` sai cobre, o que viola "cobre nunca em texto".
     - Há cores claras fixas em cerca de 25 arquivos (`bg-white`, `text-marca-preto`, hex nos gráficos).
     - `src/pages/Settings.tsx`, uma tela antiga, troca a classe `dark` à mão.
2. **Foto de perfil.**
   - **Decidido:** a foto é visível para toda a empresa.
   - **Situação hoje:**
     - `pessoas` não tem coluna de foto.
     - O único bucket é `documentos-rh`.
     - `minha_sessao()` não devolve foto.
     - `CartaoLiderado` já aceita `foto`, que hoje vem de `profile.avatar_url`, do esquema antigo.
3. **Início do liderado com animação de trilha espacial e sem espaços vazios.**
   - **Decidido:** a trilha animada ocupa toda a largura no topo, com as conquistas em pílulas dentro dela. Embaixo ficam os gráficos, numa grade de 2 colunas.
   - **Situação hoje:** os espaços vazios vêm de três lugares:
     - os cartões "Primeira missão" e "Próximas rotas" ficam soltos;
     - a grade de gráficos tem alturas diferentes;
     - os estados vazios são altos.

Regras que valem:
- cobre nunca em texto;
- ícones Lucide com traço 1,5;
- regra 11: nada de nível nem porcentagem para o liderado;
- movimento só em `transform` e `opacity`, com no máximo 300 ms nas transições e parada total com "reduzir movimento" (`useMovimentoReduzido`);
- sem emojis;
- teste vermelho primeiro;
- toda mudança de banco vira migração.

## 1. Modo escuro

**Provedor e botão**
- Em [App.tsx](../src/App.tsx), o `ThemeProvider` do `next-themes` envolve o app, com:
  - `attribute="class"`, `defaultTheme="system"`, `enableSystem`;
  - `storageKey="orbitta-tema"`, `disableTransitionOnChange`.
- `src/shared/ui/AlternarTema.tsx` (novo) é um botão com `Moon`/`Sun`:
  - texto "Tema escuro" ou "Tema claro" e `aria-pressed`;
  - na barra recolhida, só o ícone, com dica.
- Ele entra no rodapé de [Sidebar.tsx](../src/components/Sidebar.tsx), acima do Sair, e aparece na barra expandida, na recolhida e na gaveta.
- `Settings.tsx`, a tela antiga, passa a usar `useTheme`, para não brigar com o provedor.
- Landing e Login continuam escuros sempre; não mudam.

**Tokens do `.dark`** em [index.css](../src/index.css), reescritos pela identidade visual:

| Token | Valor |
|---|---|
| `background` | noite `227 60% 9%` |
| `card`, `popover` | `228 45% 14%` |
| `foreground`, `card-foreground` | branco |
| `muted-foreground` | névoa |
| `secondary`, `muted` | `228 35% 20%` |
| `border`, `input` | `228 30% 26%` |
| `primary` | azul claro `#8BB4FE` (da escala escura de gráficos) |
| `primary-foreground` | noite |
| `ring` | cobre (só contorno) |
| `--destaque` | cobre, com texto preto |

- `--tema` do liderado no escuro fica um pouco mais claro (`228 54% 16%` para `228 54% 24%`), para a barra não sumir no fundo.
- Teste antes: `src/shared/ui/contraste.ts`, uma função pura de contraste WCAG, com `contraste.test.ts`. Os pares do escuro (texto/fundo, texto suave/cartão, primary/cartão, primary-foreground/primary) precisam dar 4,5:1 ou mais. Os valores ficam num objeto exportado e o CSS usa os mesmos números.

**Gráficos**
- `paletaGrafico(estado, escuro)` em [estado.ts](../src/features/painel/estado.ts) ganha a versão escura:
  - grade `#2A3456`;
  - texto branco e texto suave névoa;
  - escala `#0546B9…#CEDFFD` (tabela da identidade);
  - no estado inativo, cinzas escuros.
- O hook `useCoresDoGrafico()` lê `resolvedTheme`.
- Ele é aplicado nos eixos, grades e dicas dos gráficos Recharts:
  - `GraficosFiltraveis` (barras e radar);
  - `GraficosDoLiderado`;
  - Desempenho (linha);
  - `InicioLider` (linha);
  - `MaturityQuadrantChart`.

**Varredura das telas logadas**
- Busca por `bg-white`, `text-marca-preto` e hex em `src/features`, `src/components` e `src/charts`.
- Superfícies passam a `bg-card`/`text-card-foreground`; textos azuis, a `text-primary`.
- Ficam como estão:
  - preto sobre cobre;
  - o painel do copiloto, que já é escuro;
  - ilustrações em traço.
- Exemplos de arquivos: `CampoPergunta` (variante clara usa `bg-card`), `rh/pages/RhConferencia.tsx`, `rh/components/CompetenciaCard.tsx`, `album/pages/Album.tsx`, `trilha/components/MapaDaRota.tsx`, `painel/components/CompetenciasDaFicha.tsx`.

## 2. Foto de perfil (visível para toda a empresa)

**Migração** `supabase/migrations/20261210000000_foto_de_perfil.sql`:
- `pessoas.foto_path text`.
- Bucket privado `fotos-perfil`: 1 MB, tipos `image/webp`, `image/jpeg` e `image/png`.
- Caminho fixo `{empresa_id}/{pessoa_id}.webp`.
- Políticas em `storage.objects` para esse bucket:
  - **leitura:** `authenticated` quando `(storage.foldername(name))[1] = public.empresa_atual()::text`;
  - **escrita, troca e remoção:** só no próprio caminho, `name = empresa_atual() || '/' || pessoa_atual() || '.webp'`.
- `definir_minha_foto(p_tem_foto boolean)`, com `security definer`, grava o caminho fixo ou `null`. O caminho nunca vem do navegador.
- `minha_sessao()` passa a devolver `pessoa.foto_path`.
- Teste antes, em `supabase/tests/fotos_perfil.sql`, rodado pelo `execute_sql` com rollback. Casos:
  - a pessoa grava a própria foto;
  - não grava no caminho de outra pessoa;
  - um colega da mesma empresa lê;
  - alguém de outra empresa não lê.

**Frontend** (`src/features/perfil/`, nova)
- `foto.ts` (puro, testado antes):
  - `validarFoto(arquivo)`: jpg, png ou webp, até 5 MB antes de reduzir, com mensagem clara;
  - `recorteQuadrado(largura, altura)`: o quadrado central.
- `api.ts`:
  - `enviarFoto(blob)`: `upload` com `upsert` mais a RPC;
  - `removerFoto()`;
  - `urlsDasFotos(caminhos)`: `createSignedUrls`, válidas por 1 hora.
- `hooks.ts`: `useFoto(caminho)` e `useFotos(caminhos)`, com cache no React Query e invalidação depois de enviar.
- `TrocarFotoDialog.tsx`:
  - escolher arquivo, prévia redonda, Salvar, Remover e Cancelar;
  - reduz no canvas para 256×256 webp;
  - erro com "Tentar de novo".
- `src/shared/ui/AvatarDaPessoa.tsx`: foto ou iniciais, com `alt` igual ao nome.
- **Onde aparece:**
  - **trocar:** cartão da conta na barra lateral (líder, RH e `CartaoLiderado`). A foto vira botão "Trocar foto de perfil", com selo `Camera`; na barra recolhida, não.
  - **mostrar:** listas do Início do líder, cartões do Time, cabeçalho da ficha e figurinhas do Álbum.
  - Os selects de `listarLiderados` e do álbum passam a incluir `foto_path`.
- `SessaoNova.pessoa` em [sessao.ts](../src/features/auth/sessao.ts) ganha `foto_path`.
- **Testes antes:**
  - `foto.test.ts`;
  - `TrocarFotoDialog.test.tsx`, com a API falsa: arquivo inválido mostra erro, salvar chama `enviarFoto`, remover chama `removerFoto`;
  - `Sidebar.test`: a foto aparece e o botão de trocar existe.

**Docs:**
- [PRD](PRD.md#matriz-de-visibilidade): linha "Foto de perfil: toda a empresa (decisão de 9/12)".
- [modelo-de-dados.md](modelo-de-dados.md): a coluna e o bucket.

## 3. Início do liderado com a trilha espacial

**`src/features/painel/components/TrilhaEspacial.tsx`** (novo)

Um cabeçalho de largura toda com o degradê do tema do liderado, em noite.

- **Topo:**
  - saudação e data;
  - 3 pílulas de conquista: competências com evidência, etapas comprovadas e desafios superados;
  - se a autoavaliação estiver pendente, o botão de destaque "Começar a autoavaliação". Ele substitui o cartão "Primeira missão".
- **SVG da trilha** (`viewBox 0 0 1000 220`):
  - um caminho curvo com a estrela do liderado no início (`EstrelaDecorativa`);
  - as etapas como planetas ao longo do caminho: comprovadas primeiro, por data; depois as ativas, por prioridade.
- **Estados das etapas** (forma e texto, nunca só cor):
  - **comprovada:** planeta cobre cheio, com o rótulo "comprovada";
  - **atual** (a primeira ativa): anel branco com pulso lento e o rótulo do passo (`PASSOS`);
  - **próximas:** contorno tracejado em névoa.
- Os nomes das tecnologias ficam em branco e o estado em névoa.
- **Caminho:** o trecho percorrido é contínuo e o que falta, tracejado.
- **Animação:**
  - na entrada, um foguete em traço fino percorre o caminho até a etapa atual (`animateMotion` com `fill="freeze"`, cerca de 2,5 s, uma vez);
  - brilhos do céu com `animate-cintilar`;
  - com "reduzir movimento", o foguete aparece parado na etapa atual e nada pisca.
- **Interação e acessibilidade:** cada planeta é um link para `/liderado/trilha`, com `aria-label` ("JWT, etapa atual: Entender") e foco com contorno cobre.
- **Celular** (abaixo de `sm`): linha do tempo vertical com os mesmos estados, sem SVG largo.
- **Sem etapas:** só a estrela e o texto "Sua trilha aparece quando um card pedir mais esforço ou você marcar um interesse", com o link para Meus cards.
- **Regras puras em `trilhaEspacial.ts`**, com teste antes:
  - `ordemDaTrilha(etapas)`: comprovadas por data, depois ativas por prioridade, e a atual marcada;
  - `pontosNaCurva(n)`: n pontos espalhados por igual na curva.
- **Dados:** a consulta de etapas em `carregarMinhaEstrela` ([painel/api.ts](../src/features/painel/api.ts)) ganha `id, passo, prioridade, criado_em`.

**[InicioLiderado.tsx](../src/features/painel/pages/InicioLiderado.tsx) sem vazios**
- `TrilhaEspacial` no topo. Saem o `CabecalhoEspacial`, o cartão "Primeira missão" e o "Próximas rotas"; os desafios abertos já viram etapas na trilha.
- "Sua evolução": o título e o filtro de período na mesma linha (`justify-between`).
- Grade `md:grid-cols-2` com `auto-rows-fr`:
  - todos os cartões com `h-full flex flex-col` e gráficos de 240 px;
  - "Onde você brilha" mostra 6 barras e um botão para ver todas;
  - "Seus últimos cards" mostra 6, com rolagem interna se passar da altura do cartão vizinho.
- Os estados vazios ficam compactos: ícone de linha mais uma frase, com cerca de 120 px.
- **Ordem:** Ritmo de conquistas, Dificuldade caindo, Onde você brilha, Seus últimos cards.

## Verificação
1. **Vitest, vermelho e depois verde:**
   - `contraste`, `foto`, `trilhaEspacial`, `TrocarFotoDialog`, `Sidebar`;
   - um teste de `AlternarTema` que confere que a classe `dark` entra no `<html>` e a escolha fica salva;
   - comando: `cd "C:/Users/talit/Documents/orbitta-app" && npx vitest run --pool=forks --no-file-parallelism`, sem falhas novas (as 3 de `LoginPage` já existiam).
2. **SQL:** aplicar a migração (a usuária roda no editor se o `apply_migration` for recusado) e rodar `supabase/tests/fotos_perfil.sql`.
3. **Tipos:** `npx tsc --noEmit -p tsconfig.app.json`.
4. **Navegador** (http://localhost:8021), em 360, 768 e 1280 px, nos temas claro e escuro:
   - em todas as telas do líder, do liderado e do RH, nada de texto cobre, cartão branco no escuro ou gráfico com eixo ilegível;
   - a foto sobe, aparece na barra e na lista do líder, e some ao remover;
   - o Início da Joana mostra o foguete indo até a etapa atual (JWT, OpenAPI ou Node.js) e nenhum buraco na grade;
   - com "reduzir movimento" ligado no sistema, nada se move.
5. **Docs:** atualizar em [identidade-visual.md](identidade-visual.md):
   - os tokens do tema escuro;
   - a regra "com mais de 8 barras, barras deitadas em ordem" (substitui "rola na horizontal");
   - a trilha espacial do Início.
