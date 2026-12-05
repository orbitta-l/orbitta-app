// Envoltório único das Edge Functions: CORS, método, autenticação, perfil
// exigido, leitura do corpo e resposta de erro em JSON. Cada função só
// escreve a própria regra.

import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";
import { ErroHttp } from "./erros.ts";

export type Perfil = "liderado" | "lider" | "rh" | "diretoria";

export interface PessoaAtual {
  id: string;
  empresa_id: string;
  nome: string;
  perfis: Perfil[];
}

export interface Contexto {
  corpo: Record<string, unknown>;
  usuario: User;
  pessoa: PessoaAtual;
  /** Cliente com o token de quem chamou: tudo passa pelas regras de acesso (RLS). */
  doUsuario: SupabaseClient;
  /** Cliente de serviço: só para criar e apagar usuários e gravar o que o RLS não libera. */
  admin: SupabaseClient;
}

interface Opcoes {
  /** A pessoa precisa ter ao menos um destes perfis. */
  perfis: Perfil[];
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function variavel(nome: string): string {
  const valor = Deno.env.get(nome);
  if (!valor) throw new ErroHttp(500, `Variável ${nome} não configurada.`);
  return valor;
}

export function servir(nomeFuncao: string, opcoes: Opcoes, executar: (ctx: Contexto) => Promise<unknown>): void {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
    if (req.method !== "POST") return json(405, { error: "Método não permitido." });

    try {
      const autorizacao = req.headers.get("Authorization");
      if (!autorizacao) throw new ErroHttp(401, "Faça login para continuar.");

      const url = variavel("SUPABASE_URL");
      const doUsuario = createClient(url, variavel("SUPABASE_ANON_KEY"), {
        global: { headers: { Authorization: autorizacao } },
        auth: { persistSession: false },
      });
      const admin = createClient(url, variavel("SUPABASE_SERVICE_ROLE_KEY"), {
        auth: { persistSession: false },
      });

      const { data: { user }, error: erroLogin } = await doUsuario.auth.getUser();
      if (erroLogin || !user) throw new ErroHttp(401, "Sessão expirada. Entre de novo.");

      const { data: linha, error: erroPessoa } = await admin
        .from("pessoas")
        .select("id, empresa_id, nome, perfis(perfil)")
        .eq("auth_user_id", user.id)
        .is("saiu_em", null)
        .maybeSingle();
      if (erroPessoa) throw new ErroHttp(500, "Não foi possível carregar seu cadastro.");
      if (!linha) throw new ErroHttp(403, "Seu usuário não está ligado a uma empresa.");

      const pessoa: PessoaAtual = {
        id: linha.id,
        empresa_id: linha.empresa_id,
        nome: linha.nome,
        perfis: (linha.perfis ?? []).map((p: { perfil: Perfil }) => p.perfil),
      };
      if (!opcoes.perfis.some((perfil) => pessoa.perfis.includes(perfil))) {
        throw new ErroHttp(403, "Seu perfil não tem acesso a esta ação.");
      }

      const corpo = await req.json().catch(() => ({}));
      if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) {
        throw new ErroHttp(400, "Corpo do pedido inválido.");
      }

      const resultado = await executar({ corpo, usuario: user, pessoa, doUsuario, admin });
      return json(200, resultado ?? { ok: true });
    } catch (erro) {
      if (erro instanceof ErroHttp) return json(erro.status, { error: erro.message });
      // Sem dados pessoais no log: só o nome da função e a mensagem técnica.
      console.error(`${nomeFuncao}: ${erro instanceof Error ? erro.message : String(erro)}`);
      return json(500, { error: "Erro inesperado no servidor. Tente de novo." });
    }
  });
}

/** Lê um texto obrigatório do corpo. */
export function texto(corpo: Record<string, unknown>, campo: string, rotulo = campo): string {
  const valor = corpo[campo];
  if (typeof valor !== "string" || !valor.trim()) throw new ErroHttp(400, `Informe ${rotulo}.`);
  return valor.trim();
}

/** Lê um texto opcional do corpo. */
export function textoOpcional(corpo: Record<string, unknown>, campo: string): string | null {
  const valor = corpo[campo];
  return typeof valor === "string" && valor.trim() ? valor.trim() : null;
}
