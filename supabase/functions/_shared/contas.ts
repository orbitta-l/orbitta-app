// Criação e remoção de contas (líder convidado pelo RH, liderado cadastrado
// pelo líder). Um só caminho: usuário no Auth com senha temporária, pessoa e
// perfil. Se um passo falha, desfaz os anteriores.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ErroHttp } from "./erros.ts";
import type { Perfil } from "./handler.ts";
import { gerarSenhaTemporaria } from "./dominio/senha.ts";

interface NovaConta {
  empresaId: string;
  nome: string;
  email: string;
  perfil: Perfil;
  /** Colunas extras de pessoas (vinculo, cargo_id, usuario_jira). */
  extras?: Record<string, unknown>;
}

export interface ContaCriada {
  pessoaId: string;
  authUserId: string;
  senhaTemporaria: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function criarConta(admin: SupabaseClient, conta: NovaConta): Promise<ContaCriada> {
  const email = conta.email.toLowerCase();
  if (!EMAIL.test(email)) throw new ErroHttp(400, "E-mail inválido.");

  const senhaTemporaria = gerarSenhaTemporaria();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: senhaTemporaria,
    email_confirm: true,
    user_metadata: { nome: conta.nome },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists" || error?.status === 422) {
      throw new ErroHttp(409, "Já existe uma conta com este e-mail.");
    }
    console.error(`criarConta: ${error?.message}`);
    throw new ErroHttp(500, "Não foi possível criar a conta.");
  }
  const authUserId = data.user.id;

  try {
    const { data: pessoa, error: erroPessoa } = await admin
      .from("pessoas")
      .insert({
        empresa_id: conta.empresaId,
        auth_user_id: authUserId,
        nome: conta.nome,
        email,
        primeiro_acesso: true,
        ...conta.extras,
      })
      .select("id")
      .single();
    if (erroPessoa || !pessoa) throw new Error(erroPessoa?.message ?? "pessoa não criada");

    const { error: erroPerfil } = await admin
      .from("perfis")
      .insert({ empresa_id: conta.empresaId, pessoa_id: pessoa.id, perfil: conta.perfil });
    if (erroPerfil) throw new Error(erroPerfil.message);

    return { pessoaId: pessoa.id, authUserId, senhaTemporaria };
  } catch (erro) {
    // Apagar o usuário do Auth apaga a pessoa e o perfil em cascata.
    await admin.auth.admin.deleteUser(authUserId);
    throw erro;
  }
}

export async function removerConta(admin: SupabaseClient, authUserId: string): Promise<void> {
  const { error } = await admin.auth.admin.deleteUser(authUserId);
  if (error) {
    console.error(`removerConta: ${error.message}`);
    throw new ErroHttp(500, "Não foi possível remover a conta.");
  }
}
