// Regras puras do Início do líder (coluna lateral): números do time, listas de
// pessoas em atenção e sem registro, e a semana com os prazos dos ciclos de
// avaliação. Só contagens, nunca porcentagem nem nota; pessoas em ordem
// alfabética. Desafio = dificuldade que se repete (tabela barreiras); barreira =
// obstáculo de fora do time (coluna impedimento, ADR 0011).

interface Pessoa {
  id: string;
  nome: string;
}

export interface PessoaDaLista {
  id: string;
  nome: string;
  motivo: string;
  numero: number;
}

const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function numerosDoTime({
  liderados,
  barreiras,
  etapas,
  hoje,
}: {
  liderados: unknown[];
  barreiras: { status: string }[];
  etapas: { status: string; comprovada_em: string | null }[];
  hoje: Date;
}) {
  const inicioDoTrimestre = new Date(hoje.getFullYear(), Math.floor(hoje.getMonth() / 3) * 3, 1);
  return {
    liderados: liderados.length,
    desafiosAbertos: barreiras.filter((b) => b.status === "aberta").length,
    etapasNoTrimestre: etapas.filter((e) => e.status === "comprovada" && e.comprovada_em && new Date(e.comprovada_em) >= inicioDoTrimestre).length,
  };
}

/** Quem tem desafio aberto ou barreira ativa agora, com o motivo em texto. */
export function pessoasEmAtencao(
  liderados: Pessoa[],
  desafios: { pessoa_id: string | null; status: string }[],
  registros: { pessoa_id: string | null; impedimento: string | null }[],
): PessoaDaLista[] {
  return liderados
    .map((p) => {
      const d = desafios.filter((x) => x.pessoa_id === p.id && x.status === "aberta").length;
      const b = registros.filter((r) => r.pessoa_id === p.id && r.impedimento && r.impedimento !== "nenhum").length;
      const motivo = [d && plural(d, "desafio aberto", "desafios abertos"), b && plural(b, "barreira de fora do time", "barreiras de fora do time")]
        .filter(Boolean)
        .join(" · ");
      return { id: p.id, nome: p.nome, motivo, numero: d + b };
    })
    .filter((p) => p.numero > 0)
    .sort(porNome);
}

/** Quem tem cards concluídos sem registro (contagem de concluidosSemRegistro). */
export function pessoasSemRegistro(liderados: Pessoa[], contagem: Map<string, number>): PessoaDaLista[] {
  return liderados
    .filter((p) => (contagem.get(p.id) ?? 0) > 0)
    .map((p) => {
      const n = contagem.get(p.id)!;
      return { id: p.id, nome: p.nome, motivo: plural(n, "card concluído sem registro", "cards concluídos sem registro"), numero: n };
    })
    .sort(porNome);
}

export interface DiaDaSemana {
  chave: string;
  rotulo: string;
  dia: number;
  hoje: boolean;
  eventos: { pessoaId: string; texto: string }[];
}

const ROTULOS = ["seg", "ter", "qua", "qui", "sex"];
const chaveLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Seg a sex da semana de hoje (no fim de semana, a seguinte), com os eventos
 * dos ciclos: prazo de quem está com o ciclo em andamento, abertura dos
 * agendados e a próxima abertura de quem só tem ciclo concluído.
 */
export function semanaDosCiclos(
  ciclos: { pessoa_id: string; status: string; abre_em: string; prazo_em: string; proxima_em: string | null }[],
  nomes: Map<string, string>,
  hoje: Date,
): DiaDaSemana[] {
  const diaDaSemana = hoje.getDay(); // 0 domingo ... 6 sábado
  const ateSegunda = diaDaSemana === 0 ? 1 : diaDaSemana === 6 ? 2 : 1 - diaDaSemana;
  const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + ateSegunda);
  const comCicloVivo = new Set(ciclos.filter((c) => c.status !== "concluido").map((c) => c.pessoa_id));

  const eventos: { chave: string; pessoaId: string; texto: string }[] = [];
  for (const c of ciclos) {
    const nome = nomes.get(c.pessoa_id);
    if (!nome) continue;
    if (c.status === "agendado") eventos.push({ chave: c.abre_em.slice(0, 10), pessoaId: c.pessoa_id, texto: `Ciclo de avaliação de ${nome} abre` });
    else if (c.status === "concluido") {
      if (c.proxima_em && !comCicloVivo.has(c.pessoa_id)) eventos.push({ chave: c.proxima_em.slice(0, 10), pessoaId: c.pessoa_id, texto: `Próximo ciclo de ${nome} abre` });
    } else eventos.push({ chave: c.prazo_em.slice(0, 10), pessoaId: c.pessoa_id, texto: `Prazo da avaliação de ${nome}` });
  }

  const chaveDeHoje = chaveLocal(hoje);
  return ROTULOS.map((rotulo, i) => {
    const d = new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + i);
    const chave = chaveLocal(d);
    return {
      chave,
      rotulo,
      dia: d.getDate(),
      hoje: chave === chaveDeHoje,
      eventos: eventos.filter((e) => e.chave === chave).map(({ pessoaId, texto }) => ({ pessoaId, texto })),
    };
  });
}

/** A aba que tem mais dados para mostrar; empate fica com a primeira da lista. */
export function abaMaisPopulada<T extends string>(contagens: [T, number][]): T {
  return contagens.reduce((melhor, atual) => (atual[1] > melhor[1] ? atual : melhor))[0];
}
