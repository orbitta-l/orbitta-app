// Barreiras (RF14) e impedimentos (RF15), em código.
// Barreira individual: dificuldade 4 ou 5 na mesma tecnologia em N cards dentro
// de D dias. Barreira do time: a mesma barreira em P pessoas. Os parâmetros
// seguem a proposta do PRD (Decisões pendentes, item 5).

import type { Impedimento } from "./registro.ts";

export const PARAMETROS_BARREIRA = { cards: 2, dias: 30, pessoas: 2 };

export interface RegistroDificuldade {
  pessoaId: string;
  tecnologia: string;
  dificuldade: number;
  data: Date;
}

const DIA_MS = 86_400_000;

export function detectarBarreiras(registros: RegistroDificuldade[], parametros = PARAMETROS_BARREIRA) {
  const dificeis = new Map<string, number[]>();
  for (const r of registros) {
    if (r.dificuldade < 4) continue;
    const k = `${r.pessoaId}\u0000${r.tecnologia}`;
    dificeis.set(k, [...(dificeis.get(k) ?? []), r.data.getTime()]);
  }

  const individuais: { pessoaId: string; tecnologia: string }[] = [];
  for (const [k, datas] of dificeis) {
    datas.sort((a, b) => a - b);
    const janela = parametros.dias * DIA_MS;
    const forma = datas.some((d, i) => i + parametros.cards - 1 < datas.length && datas[i + parametros.cards - 1] - d <= janela);
    if (forma) {
      const [pessoaId, tecnologia] = k.split("\u0000");
      individuais.push({ pessoaId, tecnologia });
    }
  }
  individuais.sort((a, b) => a.tecnologia.localeCompare(b.tecnologia) || a.pessoaId.localeCompare(b.pessoaId));

  const porTecnologia = new Map<string, number>();
  for (const b of individuais) porTecnologia.set(b.tecnologia, (porTecnologia.get(b.tecnologia) ?? 0) + 1);
  const doTime = [...porTecnologia]
    .filter(([, pessoas]) => pessoas >= parametros.pessoas)
    .map(([tecnologia, pessoas]) => ({ tecnologia, pessoas }));

  return { individuais, doTime };
}

export function contarImpedimentos(registros: { impedimento: Impedimento | null }[]) {
  const contagem: Partial<Record<Exclude<Impedimento, "nenhum">, number>> = {};
  for (const { impedimento } of registros) {
    if (!impedimento || impedimento === "nenhum") continue;
    contagem[impedimento] = (contagem[impedimento] ?? 0) + 1;
  }
  return contagem;
}
