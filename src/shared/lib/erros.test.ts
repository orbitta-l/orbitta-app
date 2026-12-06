import { describe, expect, it } from "vitest";
import { ehErroDeSessao, ErroSessaoExpirada, mensagemDeErro, mensagemPorStatus } from "./erros";

describe("mensagemPorStatus", () => {
  it("usa a mensagem que o servidor explicou, quando existe", () => {
    expect(mensagemPorStatus(429, "O limite gratuito da IA foi atingido.")).toBe("O limite gratuito da IA foi atingido.");
    expect(mensagemPorStatus(409, "Este cargo já tem um rascunho.")).toBe("Este cargo já tem um rascunho.");
  });

  it("explica o tempo limite do servidor (546), que chega sem mensagem", () => {
    expect(mensagemPorStatus(546, null)).toMatch(/tempo limite/i);
  });

  it("explica falta de conexão, servidor fora e excesso de pedidos", () => {
    expect(mensagemPorStatus(0, null)).toMatch(/conexão/i);
    expect(mensagemPorStatus(503, null)).toMatch(/indisponível/i);
    expect(mensagemPorStatus(504, null)).toMatch(/demorou/i);
    expect(mensagemPorStatus(429, null)).toMatch(/espere/i);
  });

  it("mostra o código quando o erro é desconhecido, para a equipe investigar", () => {
    expect(mensagemPorStatus(418, null)).toContain("418");
  });
});

describe("sessão expirada", () => {
  it("reconhece o token vencido nas respostas do banco", () => {
    expect(ehErroDeSessao({ code: "PGRST301", message: "JWT expired" })).toBe(true);
    expect(ehErroDeSessao({ message: "JWT expired" })).toBe(true);
    expect(ehErroDeSessao({ code: "42501", message: "permission denied" })).toBe(false);
  });

  it("tem mensagem própria, que pede para entrar de novo", () => {
    expect(mensagemDeErro(new ErroSessaoExpirada())).toMatch(/sessão expirou.*entre de novo/i);
  });
});
