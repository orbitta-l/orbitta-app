/** Erro com status HTTP e mensagem que pode ser mostrada na tela. */
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

/** Lança ErroHttp 400 se a condição for falsa. */
export function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new ErroHttp(400, mensagem);
}

/** Converte um erro do Supabase (PostgREST) em ErroHttp, sem expor detalhes internos. */
export function erroDoBanco(erro: { message: string; code?: string } | null, mensagem: string): void {
  if (!erro) return;
  console.error(`${mensagem}: ${erro.code ?? ""} ${erro.message}`);
  if (erro.code === "42501") throw new ErroHttp(403, "Acesso negado.");
  if (erro.code === "23505") throw new ErroHttp(409, `${mensagem}: registro repetido.`);
  throw new ErroHttp(500, mensagem);
}
