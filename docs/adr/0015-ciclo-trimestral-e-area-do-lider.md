# Avaliação a cada trimestre; destaques do time só por competência

O ciclo de avaliação passa de semestral para **trimestral**: a cada 3 meses, o liderado faz a autoavaliação em situações (RF07) e o líder técnico faz a avaliação comportamental (RF10). O relatório de estágio continua semestral (Lei 11.788, art. 9º, VII) e junta os dois ciclos do semestre.

**Ciclo.** Cada liderado tem um ciclo por vez em `ciclos_avaliacao` (`agendado`, `aberto`, `autoavaliacao_feita`, `concluido`). O primeiro ciclo, ao entrar no time, se chama `inicial`; os seguintes levam o trimestre em que abrem (`2027-T1`). Ao concluir, o próximo fica agendado para 3 meses depois. O líder vê a data da próxima avaliação de cada liderado, pode mudar a data ou abrir na hora. Uma rotina diária abre os ciclos que chegaram na data e cria os lembretes.

**Notificações.** O sistema avisa dentro da plataforma (sino no cabeçalho), sem e-mail no MVP: ao liderado, quando o ciclo abre, depois de 5 dias sem autoavaliação e quando o líder conclui; ao líder, quando a autoavaliação é concluída, quando a avaliação está pendente há 7 dias, nas avaliações da semana e no alerta de desenvolvimento parado. Cada pessoa lê e marca só as próprias; quem cria é o banco (gatilhos e rotina diária).

**A parte técnica continua vindo só de evidências** (regra 7, [ADR 0004](0004-primeira-avaliacao-sem-nota-tecnica.md)): o líder vê a autoavaliação técnica do liderado, mas avalia só o comportamental.

**Destaques do time são competências, nunca pessoas** (regra 24): "competências mais fortes do time" e "onde o time mais precisa crescer" (maior distância para o modelo de cargo). Gráficos com pessoas ficam sempre em ordem alfabética.

Escolhemos o trimestre porque, com trilhas de poucas semanas e estagiários com contrato curto, o semestre deixava o líder sem conversa de acompanhamento por tempo demais; o custo para o líder segue pequeno (cerca de 5 minutos por liderado, com rascunho da IA).

Decidido em 2026-12-09.
