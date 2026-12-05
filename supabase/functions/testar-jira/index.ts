// RI08: testa se o projeto do Jira informado pelo líder existe e pode ser lido.
// As credenciais de leitura ficam nos segredos da função:
//   npx supabase secrets set JIRA_BASE_URL=https://empresa.atlassian.net JIRA_EMAIL=... JIRA_API_TOKEN=...

import { servir, texto } from "../_shared/handler.ts";

servir("testar-jira", { perfis: ["lider"] }, async ({ corpo }) => {
  const projeto = texto(corpo, "projeto", "a chave do projeto no Jira").toUpperCase();

  const base = Deno.env.get("JIRA_BASE_URL");
  const email = Deno.env.get("JIRA_EMAIL");
  const token = Deno.env.get("JIRA_API_TOKEN");
  if (!base || !email || !token) {
    return { ok: false, mensagem: "A conexão com o Jira ainda não foi configurada pela equipe técnica. O time foi salvo mesmo assim." };
  }

  try {
    const resposta = await fetch(`${base.replace(/\/$/, "")}/rest/api/3/project/${encodeURIComponent(projeto)}`, {
      headers: { Authorization: `Basic ${btoa(`${email}:${token}`)}`, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (resposta.ok) {
      const dados = await resposta.json();
      return { ok: true, mensagem: `Conectado ao projeto ${dados.name ?? projeto}.` };
    }
    if (resposta.status === 404) return { ok: false, mensagem: `O projeto ${projeto} não foi encontrado no Jira.` };
    if (resposta.status === 401 || resposta.status === 403) {
      return { ok: false, mensagem: "O Jira recusou o acesso. Confira se a conta de leitura vê esse projeto." };
    }
    return { ok: false, mensagem: `O Jira respondeu com erro ${resposta.status}. Tente de novo mais tarde.` };
  } catch {
    return { ok: false, mensagem: "O Jira não respondeu a tempo. Tente de novo mais tarde." };
  }
});
