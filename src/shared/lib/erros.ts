// Erros prontos para a tela: cada falha conhecida vira uma mensagem específica,
// e a sessão expirada tem um tipo próprio para a tela oferecer "Entrar de novo".

/** A sessão venceu e não deu para renovar: a pessoa precisa entrar de novo. */
export class ErroSessaoExpirada extends Error {
  constructor() {
    super("Sua sessão expirou. Entre de novo para continuar.");
    this.name = "ErroSessaoExpirada";
  }
}

/** Mensagem de um erro pronta para a tela. */
export function mensagemDeErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Algo deu errado. Tente de novo.";
}

/** Verdadeiro quando o banco recusou o pedido porque o token venceu ou é inválido. */
export function ehErroDeSessao(erro: { code?: string; message?: string } | null | undefined): boolean {
  if (!erro) return false;
  return erro.code === "PGRST301" || erro.code === "PGRST303" || /jwt (expired|invalid)|invalid jwt/i.test(erro.message ?? "");
}

/**
 * Mensagem para a resposta de uma Edge Function. A mensagem do servidor, quando
 * existe, já explica o caso (ex.: limite da IA); senão, explica pelo status.
 */
export function mensagemPorStatus(status: number, mensagemDoServidor: string | null): string {
  if (status === 401) return new ErroSessaoExpirada().message;
  if (mensagemDoServidor) return mensagemDoServidor;
  switch (status) {
    case 0:
      return "Sem conexão com o servidor. Confira a internet e tente de novo.";
    case 429:
      return "Muitos pedidos seguidos. Espere um minuto e tente de novo.";
    case 502:
    case 503:
      return "O servidor está indisponível agora. Tente de novo em instantes.";
    case 504:
      return "O servidor demorou demais para responder. Tente de novo.";
    case 546:
      return "A geração passou do tempo limite do servidor (2 minutos e meio). Tente de novo; costuma dar certo na tentativa seguinte.";
    default:
      return `Não foi possível concluir a ação (erro ${status}). Tente de novo; se repetir, avise a equipe com este número.`;
  }
}
