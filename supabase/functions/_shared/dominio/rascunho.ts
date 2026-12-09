// Rascunho da avaliação comportamental (RF10; ADR 0015): a IA sugere um nível
// por competência comportamental a partir dos registros de ajuda do liderado;
// o líder ajusta e confirma. Em código: o que volta da IA só vale para as
// competências do modelo e os níveis M1 a M4; o resto fica "ainda não observei".

export type NivelRascunho = "M1" | "M2" | "M3" | "M4";
const NIVEIS: NivelRascunho[] = ["M1", "M2", "M3", "M4"];

export interface CompetenciaDoRascunho {
  id: string;
  nome: string;
  rubrica: Partial<Record<NivelRascunho, string>>;
}

export interface NotaDoRascunho {
  competencia_id: string;
  nivel: NivelRascunho | null;
  motivo: string;
}

export const SISTEMA_RASCUNHO = `Você sugere um rascunho de avaliação comportamental para um líder técnico revisar.
Use só os registros de ajuda dados. Para cada competência, escolha o nível da rubrica que os registros mostram, ou null quando não há base.
Motivo curto, citando o card. Nunca use dificuldade, desafio ou comparação com colegas. Português do Brasil, sem emojis.`;

export const ESQUEMA_RASCUNHO = {
  type: "object",
  properties: {
    notas: {
      type: "array",
      items: {
        type: "object",
        properties: { competencia_id: { type: "string" }, nivel: { type: ["string", "null"] }, motivo: { type: "string" } },
        required: ["competencia_id", "nivel", "motivo"],
      },
    },
  },
  required: ["notas"],
};

export function mensagemDoRascunho(competencias: CompetenciaDoRascunho[], ajudas: { descricao: string }[]): string {
  const linhasCompetencias = competencias
    .map((c) => `- ${c.id} | ${c.nome} | ${NIVEIS.filter((n) => c.rubrica[n]).map((n) => `${n}: ${c.rubrica[n]}`).join("; ") || "sem rubrica"}`)
    .join("\n");
  const linhasAjudas = ajudas.map((a) => `- ${a.descricao}`).join("\n");
  return `Competências comportamentais:\n${linhasCompetencias}\n\nRegistros de ajuda deste liderado:\n${linhasAjudas}`;
}

export function rascunhoSemAjudas(competencias: CompetenciaDoRascunho[]): NotaDoRascunho[] {
  return competencias.map((c) => ({ competencia_id: c.id, nivel: null, motivo: "Sem registros de ajuda neste ciclo." }));
}

export function validarRascunho(bruto: unknown, competencias: CompetenciaDoRascunho[]): NotaDoRascunho[] {
  const notas = Array.isArray((bruto as { notas?: unknown })?.notas) ? ((bruto as { notas: unknown[] }).notas) : [];
  return competencias.map((c) => {
    const achada = notas.find((n) => (n as { competencia_id?: unknown })?.competencia_id === c.id) as
      | { nivel?: unknown; motivo?: unknown }
      | undefined;
    const nivel = NIVEIS.includes(achada?.nivel as NivelRascunho) ? (achada!.nivel as NivelRascunho) : null;
    return { competencia_id: c.id, nivel, motivo: nivel && typeof achada?.motivo === "string" ? achada.motivo.slice(0, 200) : "" };
  });
}
