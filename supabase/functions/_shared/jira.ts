// Acesso de leitura ao Jira Cloud (API v3). As credenciais ficam nos segredos
// das Edge Functions: JIRA_BASE_URL, JIRA_EMAIL e JIRA_API_TOKEN.

import { ErroHttp } from "./erros.ts";

export interface CredenciaisJira {
  base: string;
  autorizacao: string;
}

export function credenciaisJira(): CredenciaisJira | null {
  const base = Deno.env.get("JIRA_BASE_URL");
  const email = Deno.env.get("JIRA_EMAIL");
  const token = Deno.env.get("JIRA_API_TOKEN");
  if (!base || !email || !token) return null;
  return { base: base.replace(/\/$/, ""), autorizacao: `Basic ${btoa(`${email}:${token}`)}` };
}

export async function getJira<T>(cred: CredenciaisJira, caminho: string): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${cred.base}${caminho}`, {
      headers: { Authorization: cred.autorizacao, Accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ErroHttp(504, "O Jira não respondeu a tempo. Tente de novo mais tarde.");
  }
  if (resposta.status === 401 || resposta.status === 403) {
    throw new ErroHttp(502, "O Jira recusou o acesso. Confira se a conta de leitura vê esse projeto.");
  }
  if (resposta.status === 404) throw new ErroHttp(404, "O projeto não foi encontrado no Jira.");
  if (!resposta.ok) throw new ErroHttp(502, `O Jira respondeu com erro ${resposta.status}. Tente de novo mais tarde.`);
  return (await resposta.json()) as T;
}

export interface CardJira {
  key: string;
  fields: {
    description?: unknown;
    updated?: string;
    assignee?: { accountId: string; displayName?: string; emailAddress?: string } | null;
  };
}

/** Lê os cards do projeto (todos, ou os alterados desde uma data), página por página. */
export async function lerCardsDoProjeto(cred: CredenciaisJira, projeto: string, desde: Date | null): Promise<CardJira[]> {
  let jql = `project = "${projeto.replace(/"/g, "")}"`;
  if (desde) {
    // Um dia de folga: o Jira compara no fuso da conta de leitura.
    const d = new Date(desde.getTime() - 86_400_000);
    const pad = (n: number) => String(n).padStart(2, "0");
    jql += ` AND updated >= "${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}"`;
  }
  jql += " ORDER BY updated DESC";

  const cards: CardJira[] = [];
  let proxima: string | undefined;
  for (let pagina = 0; pagina < 10; pagina++) {
    const params = new URLSearchParams({ jql, fields: "description,assignee,updated", maxResults: "100" });
    if (proxima) params.set("nextPageToken", proxima);
    const resposta = await getJira<{ issues?: CardJira[]; nextPageToken?: string; isLast?: boolean }>(
      cred,
      `/rest/api/3/search/jql?${params}`,
    );
    cards.push(...(resposta.issues ?? []));
    if (resposta.isLast !== false || !resposta.nextPageToken) break;
    proxima = resposta.nextPageToken;
  }
  return cards;
}

/** accountId do usuário do Jira pelo e-mail (a conta de leitura precisa enxergar e-mails). */
export async function contaJiraPorEmail(cred: CredenciaisJira, email: string): Promise<string | null> {
  try {
    const usuarios = await getJira<{ accountId: string; emailAddress?: string }[]>(
      cred,
      `/rest/api/3/user/search?query=${encodeURIComponent(email)}`,
    );
    const exato = usuarios.find((u) => u.emailAddress?.toLowerCase() === email.toLowerCase());
    return (exato ?? (usuarios.length === 1 ? usuarios[0] : null))?.accountId ?? null;
  } catch {
    return null;
  }
}
