// Desempenho do time (/lider/desempenho; RF22, ADR 0015): funções puras dos
// gráficos novos. Pessoas sempre em ordem alfabética; destaques do time são
// competências, nunca pessoas (regra 24); dificuldade não entra em nenhum
// número (regra 6); competência não observada fica fora da média (regra 10.4).

export type Nivel = "M1" | "M2" | "M3" | "M4";
const VALOR: Record<Nivel, number> = { M1: 1, M2: 2, M3: 3, M4: 4 };

const ROTULO_BARREIRA: Record<string, string> = {
  rede_infraestrutura: "Rede ou infraestrutura",
  acesso_permissao: "Acesso ou permissão",
  ambiente_fora_do_ar: "Ambiente ou ferramenta fora do ar",
  dependencia_outro_time: "Dependência de outro time",
  cliente_fornecedor: "Cliente ou fornecedor",
  outro: "Outro",
};

const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
const umaCasa = (n: number) => Math.round(n * 10) / 10;

export interface CompetenciaDoLiderado {
  competenciaId: string;
  nome: string;
  tipo: "tecnica" | "comportamental";
  nivel: Nivel | null;
  situacao: "nao_observada" | "em_formacao" | "demonstrada";
}

export interface PessoaDoDesempenho {
  id: string;
  nome: string;
  competencias: CompetenciaDoLiderado[];
  /** Nível esperado pelo modelo de cargo da pessoa, por competência. */
  esperado: Map<string, Nivel>;
}

export interface LinhaDeGap {
  competenciaId: string;
  nome: string;
  tipo: "tecnica" | "comportamental";
  /** Nível esperado médio (0 a 4). */
  esperado: number;
  /** Nível médio atual de quem tem a competência observada (0 a 4). */
  medio: number;
  distancia: number;
  /** Quantos liderados estão abaixo do esperado. */
  abaixo: number;
  /** Ids de quem está abaixo (para cruzar com etapas ativas; não aparecem na tela). */
  idsAbaixo: string[];
}

/** Distância para o modelo de cargo, por competência, da maior para a menor. */
export function gapsDoTime(pessoas: PessoaDoDesempenho[], filtros: { tipo?: "tecnica" | "comportamental" } = {}) {
  const acumulado = new Map<string, { nome: string; tipo: LinhaDeGap["tipo"]; esperados: number[]; atuais: number[]; idsAbaixo: string[]; naoObservada: number }>();
  for (const p of pessoas) {
    for (const c of p.competencias) {
      if (filtros.tipo && c.tipo !== filtros.tipo) continue;
      const esperado = p.esperado.get(c.competenciaId);
      if (!esperado) continue;
      const a = acumulado.get(c.competenciaId) ?? { nome: c.nome, tipo: c.tipo, esperados: [], atuais: [], idsAbaixo: [], naoObservada: 0 };
      if (c.situacao === "nao_observada") {
        a.naoObservada += 1;
      } else {
        const atual = c.nivel ? VALOR[c.nivel] : 0;
        a.esperados.push(VALOR[esperado]);
        a.atuais.push(atual);
        if (atual < VALOR[esperado]) a.idsAbaixo.push(p.id);
      }
      acumulado.set(c.competenciaId, a);
    }
  }
  const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
  const linhas: LinhaDeGap[] = [...acumulado]
    .filter(([, a]) => a.atuais.length > 0)
    .map(([competenciaId, a]) => {
      const esperado = umaCasa(media(a.esperados));
      const medio = umaCasa(media(a.atuais));
      return { competenciaId, nome: a.nome, tipo: a.tipo, esperado, medio, distancia: umaCasa(esperado - medio), abaixo: a.idsAbaixo.length, idsAbaixo: a.idsAbaixo };
    })
    .sort((x, y) => y.distancia - x.distancia || x.nome.localeCompare(y.nome, "pt-BR"));
  const naoObservadas = [...acumulado]
    .filter(([, a]) => a.naoObservada > 0)
    .map(([competenciaId, a]) => ({ competenciaId, nome: a.nome, pessoas: a.naoObservada }))
    .sort(porNome);
  return { linhas, naoObservadas };
}

/** As 5 competências mais fortes e as 5 com maior distância: só competências. */
export function destaquesDoTime(linhas: LinhaDeGap[]) {
  const semPessoas = (l: LinhaDeGap) => ({ competenciaId: l.competenciaId, nome: l.nome, tipo: l.tipo, medio: l.medio, esperado: l.esperado, distancia: l.distancia });
  return {
    maisFortes: [...linhas].sort((a, b) => b.medio - a.medio || a.nome.localeCompare(b.nome, "pt-BR")).slice(0, 5).map(semPessoas),
    ondeMaisPrecisaCrescer: linhas.filter((l) => l.distancia > 0).slice(0, 5).map(semPessoas),
  };
}

export function prontidaoPorLiderado(liderados: { id: string; nome: string; cargo: string | null }[], maturidades: Map<string, { prontidao_pct: number }>) {
  return liderados
    .filter((l) => maturidades.has(l.id))
    .map((l) => ({ id: l.id, nome: l.nome, cargo: l.cargo, pct: maturidades.get(l.id)!.prontidao_pct }))
    .sort(porNome);
}

function chaveDoMes(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Etapas comprovadas por mês nos últimos N meses e, no mesmo mês do período anterior, a comparação. */
export function etapasPorMes(comprovadasEm: string[], meses: number, agora: Date) {
  const base = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
  const contagem = new Map<string, number>();
  for (const iso of comprovadasEm) {
    const k = chaveDoMes(new Date(iso));
    contagem.set(k, (contagem.get(k) ?? 0) + 1);
  }
  return Array.from({ length: meses }, (_, i) => {
    const mes = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - (meses - 1 - i), 1));
    const anterior = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth() - meses, 1));
    return { mes: chaveDoMes(mes), etapas: contagem.get(chaveDoMes(mes)) ?? 0, anterior: contagem.get(chaveDoMes(anterior)) ?? 0 };
  });
}

/** Barreiras abertas agora: obstáculos de fora do time, com os dias travados. */
export function barreirasAbertas<R extends { pessoa_id: string; impedimento: string | null; impedimento_desde: string | null; card: { chave: string; url: string } | null }>(
  registros: R[],
  nomes: Map<string, string>,
  agora: Date,
) {
  return registros
    .filter((r) => r.impedimento && r.impedimento !== "nenhum" && r.card && nomes.has(r.pessoa_id))
    .map((r) => ({
      chave: r.card!.chave,
      url: r.card!.url,
      pessoa: nomes.get(r.pessoa_id)!,
      categoria: ROTULO_BARREIRA[r.impedimento!] ?? r.impedimento!,
      dias: r.impedimento_desde ? Math.max(0, Math.floor((agora.getTime() - new Date(r.impedimento_desde).getTime()) / 86_400_000)) : 0,
    }))
    .sort((a, b) => a.pessoa.localeCompare(b.pessoa, "pt-BR") || a.chave.localeCompare(b.chave, "pt-BR", { numeric: true }));
}

/** CSV com ponto e vírgula (abre direto no Excel em português). */
export function paraCsv<T extends Record<string, unknown>>(linhas: T[], colunas: { chave: keyof T & string; rotulo: string }[]): string {
  const celula = (v: unknown) => {
    const t = v === null || v === undefined ? "" : String(v);
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return [colunas.map((c) => celula(c.rotulo)).join(";"), ...linhas.map((l) => colunas.map((c) => celula(l[c.chave])).join(";"))].join("\n");
}
