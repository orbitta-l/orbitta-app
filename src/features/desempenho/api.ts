// Dados do Desempenho que o painel ainda não carregava: nível esperado pelo
// modelo de cargo de cada liderado, etapas comprovadas e barreiras abertas.
// Tudo pelo RLS do líder (pode_ver): só o próprio time.

import { db, garantir } from "@/shared/lib/supabase";
import type { CompetenciaCalculada } from "@/features/painel/painel";
import type { Nivel, PessoaDoDesempenho } from "./desempenho";

export async function carregarDesempenho(liderados: { id: string; nome: string }[], timeId: string) {
  const ids = liderados.length ? liderados.map((l) => l.id) : ["00000000-0000-0000-0000-000000000000"];
  const [maturidades, etapas, registros] = await Promise.all([
    db.from("maturidade_calculos").select("pessoa_id, modelo_cargo_id, por_competencia, calculado_em").in("pessoa_id", ids).order("calculado_em", { ascending: false }),
    db.from("etapas").select("pessoa_id, tecnologia, status, comprovada_em").in("pessoa_id", ids),
    db.from("registros_card").select("pessoa_id, impedimento, impedimento_desde, cards(chave_externa, url)").eq("time_id", timeId).neq("impedimento", "nenhum"),
  ]);
  const ultima = new Map<string, { modelo_cargo_id: string | null; por_competencia: CompetenciaCalculada[] }>();
  for (const m of garantir(maturidades, "Não foi possível carregar a maturidade") as unknown as { pessoa_id: string; modelo_cargo_id: string | null; por_competencia: CompetenciaCalculada[] }[]) {
    if (!ultima.has(m.pessoa_id)) ultima.set(m.pessoa_id, m);
  }

  const modelos = [...new Set([...ultima.values()].map((m) => m.modelo_cargo_id).filter((x): x is string => !!x))];
  const idsCompetencias = [...new Set([...ultima.values()].flatMap((m) => (m.por_competencia ?? []).map((c) => c.competenciaId)))];
  const [esperados, nomes] = await Promise.all([
    modelos.length
      ? db.from("modelo_competencias").select("modelo_cargo_id, competencia_id, nivel_esperado").in("modelo_cargo_id", modelos)
      : Promise.resolve({ data: [], error: null }),
    idsCompetencias.length ? db.from("competencias").select("id, nome").in("id", idsCompetencias) : Promise.resolve({ data: [], error: null }),
  ]);
  const esperadoPorModelo = new Map<string, Map<string, Nivel>>();
  for (const e of (garantir(esperados, "Não foi possível carregar o modelo de cargo") ?? []) as { modelo_cargo_id: string; competencia_id: string; nivel_esperado: Nivel | null }[]) {
    if (!e.nivel_esperado) continue;
    if (!esperadoPorModelo.has(e.modelo_cargo_id)) esperadoPorModelo.set(e.modelo_cargo_id, new Map());
    esperadoPorModelo.get(e.modelo_cargo_id)!.set(e.competencia_id, e.nivel_esperado);
  }
  const nome = new Map(((garantir(nomes, "Não foi possível carregar as competências") ?? []) as { id: string; nome: string }[]).map((c) => [c.id, c.nome]));

  const pessoas: PessoaDoDesempenho[] = liderados
    .filter((l) => ultima.has(l.id))
    .map((l) => {
      const m = ultima.get(l.id)!;
      return {
        id: l.id,
        nome: l.nome,
        competencias: (m.por_competencia ?? []).map((c) => ({ competenciaId: c.competenciaId, nome: nome.get(c.competenciaId) ?? "Competência", tipo: c.tipo, nivel: c.nivel, situacao: c.situacao })),
        esperado: (m.modelo_cargo_id && esperadoPorModelo.get(m.modelo_cargo_id)) || new Map(),
      };
    });

  return {
    pessoas,
    etapas: garantir(etapas, "Não foi possível carregar as etapas") as { pessoa_id: string; tecnologia: string; status: string; comprovada_em: string | null }[],
    barreiras: (garantir(registros, "Não foi possível carregar as barreiras") as unknown as {
      pessoa_id: string; impedimento: string | null; impedimento_desde: string | null; cards: { chave_externa: string; url: string } | null;
    }[]).map((r) => ({ ...r, card: r.cards ? { chave: r.cards.chave_externa, url: r.cards.url } : null })),
  };
}
