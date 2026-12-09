// RF24: copiloto do líder técnico (docs/plano-copiloto.md, parte 2).
//   1. rotear: a IA (tarefa "extracao") diz a intenção, o tema e a pessoa citada;
//      pessoa de fora do time recebe "sem acesso" e pergunta fora do escopo
//      recebe uma resposta fixa, sem segunda chamada;
//   2. buscar: dados do time com o token do líder (RLS e pode_ver), em fontes F1..Fn;
//   3. responder: a IA (tarefa "julgamento") responde só com as fontes; em código,
//      afirmação sem fonte existente é descartada e os ids viram links.
// Nada é guardado além do registro de uso em uso_ia (feito pelo ia.ts).

import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp, erroDoBanco } from "../_shared/erros.ts";
import { gerarJson } from "../_shared/ia.ts";
import { catalogoDeTecnologias } from "../_shared/registro.ts";
import {
  ESQUEMA_RESPOSTA,
  ESQUEMA_ROTEAMENTO,
  filtrarPorTema,
  historicoEnxuto,
  type Intencao,
  INTENCOES,
  mensagemDeResposta,
  montarFontes,
  pessoaDoTime,
  RESPOSTA_FORA_DO_ESCOPO,
  RESPOSTA_SEM_ACESSO,
  RESPOSTA_SEM_DADOS,
  SISTEMA_RESPOSTA,
  SISTEMA_ROTEAMENTO,
  type Troca,
  validarResposta,
} from "../_shared/dominio/copiloto.ts";

function respostaFixa(intencao: Intencao, textoFixo: string) {
  return { intencao, afirmacoes: [{ texto: textoFixo, links: [] }], sem_dados: true };
}

servir("copiloto", { perfis: ["lider"] }, async ({ corpo, pessoa, admin, doUsuario }) => {
  const pergunta = texto(corpo, "pergunta", "a pergunta").slice(0, 500);
  const historico = historicoEnxuto(
    (Array.isArray(corpo.historico) ? corpo.historico : [])
      .filter((t): t is Troca => typeof t?.pergunta === "string" && typeof t?.resposta === "string"),
  );

  const { data: time, error: erroTime } = await doUsuario.from("times").select("id").eq("lider_id", pessoa.id).maybeSingle();
  erroDoBanco(erroTime, "Não foi possível carregar o seu time");
  if (!time) throw new ErroHttp(404, "Crie o seu time antes de usar o copiloto.");

  const { data: linhasMembros, error: erroMembros } = await doUsuario
    .from("membros_time")
    .select("pessoa_id, pessoas(nome)")
    .eq("time_id", time.id)
    .eq("papel", "liderado");
  erroDoBanco(erroMembros, "Não foi possível carregar o time");
  const membros = (linhasMembros ?? []).map((m) => ({ id: m.pessoa_id as string, nome: (m.pessoas as unknown as { nome: string } | null)?.nome ?? "" }));

  // 1. Rotear.
  const rota = (await gerarJson({
    admin,
    empresaId: pessoa.empresa_id,
    funcionalidade: "copiloto",
    tarefa: "extracao",
    sistema: SISTEMA_ROTEAMENTO,
    mensagem: `Pergunta: ${pergunta}\nPessoas do time: ${membros.map((m) => m.nome).join(", ") || "nenhuma"}`,
    esquema: ESQUEMA_ROTEAMENTO,
    maxTokens: 400,
    raciocinio: "baixo",
  })) as { intencao?: string; tema?: string; pessoa_citada?: string };
  const intencao: Intencao = INTENCOES.includes(rota.intencao as Intencao) ? (rota.intencao as Intencao) : "quem_sabe";

  if (intencao === "fora_do_escopo") return respostaFixa(intencao, RESPOSTA_FORA_DO_ESCOPO);
  const citada = pessoaDoTime(rota.pessoa_citada, membros);
  if (citada.situacao === "fora_do_time") return respostaFixa(intencao, RESPOSTA_SEM_ACESSO);

  // 2. Buscar, com o token do líder: o RLS (pode_ver) limita ao próprio time.
  const ids = citada.situacao === "do_time" ? [citada.id] : membros.map((m) => m.id);
  if (!ids.length) return respostaFixa(intencao, RESPOSTA_SEM_DADOS);
  const [evidencias, registros, desafios, etapas, ciclos] = await Promise.all([
    doUsuario.from("evidencias").select("pessoa_id, tecnologia, tipo, descricao, url_origem, competencias(nome)").in("pessoa_id", ids).neq("tipo", "autoavaliacao").order("criado_em", { ascending: false }).limit(150),
    doUsuario.from("registros_card").select("pessoa_id, tecnologias, dificuldade, tema_dificuldade, impedimento, impedimento_registrado, cards(chave_externa, url)").eq("time_id", time.id).in("pessoa_id", ids),
    doUsuario.from("barreiras").select("pessoa_id, tecnologia, escopo").eq("time_id", time.id).eq("status", "aberta"),
    doUsuario.from("etapas").select("pessoa_id, tecnologia, status").in("pessoa_id", ids).in("status", ["ativa", "comprovada", "ajuste_pedido"]),
    doUsuario.from("ciclos_avaliacao").select("pessoa_id, status, ciclo").in("pessoa_id", ids).in("status", ["aberto", "autoavaliacao_feita"]),
  ]);
  erroDoBanco(evidencias.error, "Não foi possível ler as evidências");
  erroDoBanco(registros.error, "Não foi possível ler os registros");

  const todas = montarFontes({
    membros,
    evidencias: (evidencias.data ?? []).map((e) => ({
      pessoa_id: e.pessoa_id as string,
      tecnologia: e.tecnologia as string | null,
      competencia: (e.competencias as unknown as { nome: string } | null)?.nome ?? null,
      tipo: e.tipo as string,
      descricao: e.descricao as string,
      url_origem: e.url_origem as string | null,
    })),
    registros: (registros.data ?? []).map((r) => {
      const card = r.cards as unknown as { chave_externa: string; url: string } | null;
      return {
        pessoa_id: r.pessoa_id as string,
        tecnologias: r.tecnologias as string[],
        dificuldade: r.dificuldade as number | null,
        tema_dificuldade: r.tema_dificuldade as string | null,
        impedimento: r.impedimento as string | null,
        impedimento_registrado: r.impedimento_registrado as string | null,
        card: card ? { chave: card.chave_externa, url: card.url } : null,
      };
    }),
    desafios: (desafios.data ?? []) as { pessoa_id: string | null; tecnologia: string; escopo: string }[],
    etapas: (etapas.data ?? []) as { pessoa_id: string; tecnologia: string; status: string }[],
    // Sem a tabela de ciclos (antes da migração), a lista fica vazia.
    avaliacoes: ciclos.error ? [] : ((ciclos.data ?? []) as { pessoa_id: string; status: string; ciclo: string }[]),
  });

  const porIntencao: Partial<Record<Intencao, string[]>> = {
    barreiras: ["barreira"],
    desafios: ["desafio", "dificuldade"],
    trilhas: ["etapa", "desafio"],
    avaliacoes: ["avaliacao"],
  };
  const tipos = porIntencao[intencao];
  const doTipo = tipos ? todas.filter((f) => tipos.includes(f.tipo)) : todas;
  const fontes = filtrarPorTema(doTipo, tipos ? "" : rota.tema, await catalogoDeTecnologias(admin));
  if (!fontes.length) return respostaFixa(intencao, RESPOSTA_SEM_DADOS);

  // 3. Responder só com as fontes.
  const bruto = await gerarJson({
    admin,
    empresaId: pessoa.empresa_id,
    funcionalidade: "copiloto",
    tarefa: "julgamento",
    sistema: SISTEMA_RESPOSTA,
    mensagem: mensagemDeResposta(pergunta, fontes, historico),
    esquema: ESQUEMA_RESPOSTA,
    maxTokens: 2000,
  });
  const { afirmacoes, semDados } = validarResposta(bruto, fontes);
  if (semDados) return respostaFixa(intencao, RESPOSTA_SEM_DADOS);
  return { intencao, afirmacoes, sem_dados: false };
});
