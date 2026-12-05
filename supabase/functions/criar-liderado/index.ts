// RI09: o líder cadastra um liderado no próprio time. O cargo precisa ter um
// modelo aprovado pelo RH. Sem sexo e sem data de nascimento (minimização).

import { servir, texto, textoOpcional } from "../_shared/handler.ts";
import { ErroHttp } from "../_shared/erros.ts";
import { criarConta, removerConta } from "../_shared/contas.ts";

const VINCULOS = ["estagiario", "efetivo"];

servir("criar-liderado", { perfis: ["lider"] }, async ({ corpo, pessoa, admin }) => {
  const timeId = texto(corpo, "time_id", "o time");
  const nome = texto(corpo, "nome", "o nome");
  const email = texto(corpo, "email", "o e-mail");
  const cargoId = texto(corpo, "cargo_id", "o cargo");
  const vinculo = texto(corpo, "vinculo", "o vínculo");
  const usuarioJira = textoOpcional(corpo, "usuario_jira");
  if (!VINCULOS.includes(vinculo)) throw new ErroHttp(400, "Vínculo deve ser estagiário ou efetivo.");

  const { data: time } = await admin
    .from("times")
    .select("id, empresa_id")
    .eq("id", timeId)
    .eq("lider_id", pessoa.id)
    .maybeSingle();
  if (!time) throw new ErroHttp(403, "Você só cadastra liderados no seu time.");

  const { data: modelo } = await admin
    .from("modelos_cargo")
    .select("id")
    .eq("cargo_id", cargoId)
    .eq("empresa_id", pessoa.empresa_id)
    .eq("status", "aprovado")
    .maybeSingle();
  if (!modelo) throw new ErroHttp(400, "Este cargo ainda não tem modelo aprovado pelo RH.");

  const conta = await criarConta(admin, {
    empresaId: pessoa.empresa_id,
    nome,
    email,
    perfil: "liderado",
    extras: { vinculo, cargo_id: cargoId, usuario_jira: usuarioJira },
  });

  const { error } = await admin
    .from("membros_time")
    .insert({ empresa_id: pessoa.empresa_id, time_id: timeId, pessoa_id: conta.pessoaId, papel: "liderado" });
  if (error) {
    await removerConta(admin, conta.authUserId);
    throw new ErroHttp(500, "Não foi possível ligar o liderado ao time.");
  }

  return { pessoa_id: conta.pessoaId, senha_temporaria: conta.senhaTemporaria };
});
