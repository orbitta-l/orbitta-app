// RI08: testa se o projeto do Jira informado pelo líder existe e pode ser lido.
// As credenciais de leitura ficam nos segredos da função:
//   npx supabase secrets set JIRA_BASE_URL=https://empresa.atlassian.net JIRA_EMAIL=... JIRA_API_TOKEN=...

import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp } from "../_shared/erros.ts";
import { credenciaisJira, getJira } from "../_shared/jira.ts";

servir("testar-jira", { perfis: ["lider"] }, async ({ corpo }) => {
  const projeto = texto(corpo, "projeto", "a chave do projeto no Jira").toUpperCase();

  const cred = credenciaisJira();
  if (!cred) {
    return { ok: false, mensagem: "A conexão com o Jira ainda não foi configurada pela equipe técnica. O time foi salvo mesmo assim." };
  }

  try {
    const dados = await getJira<{ name?: string }>(cred, `/rest/api/3/project/${encodeURIComponent(projeto)}`);
    return { ok: true, mensagem: `Conectado ao projeto ${dados.name ?? projeto}.` };
  } catch (erro) {
    if (erro instanceof ErroHttp) {
      return { ok: false, mensagem: erro.status === 404 ? `O projeto ${projeto} não foi encontrado no Jira.` : erro.message };
    }
    return { ok: false, mensagem: "O Jira não respondeu a tempo. Tente de novo mais tarde." };
  }
});
