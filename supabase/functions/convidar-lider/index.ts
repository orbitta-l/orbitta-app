// RI06: o RH convida um líder técnico. Devolve a senha temporária para o RH
// repassar; o líder troca no primeiro acesso.

import { servir, texto, textoOpcional } from "../_shared/handler.ts";
import { criarConta } from "../_shared/contas.ts";

servir("convidar-lider", { perfis: ["rh"] }, async ({ corpo, pessoa, admin }) => {
  const nome = texto(corpo, "nome", "o nome");
  const email = texto(corpo, "email", "o e-mail");
  const usuarioJira = textoOpcional(corpo, "usuario_jira");

  const conta = await criarConta(admin, {
    empresaId: pessoa.empresa_id,
    nome,
    email,
    perfil: "lider",
    extras: { usuario_jira: usuarioJira },
  });

  return { pessoa_id: conta.pessoaId, senha_temporaria: conta.senhaTemporaria };
});
