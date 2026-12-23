import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { authFalso, reiniciarAuthFalso } from "@/testes/authFalso";
import Login from "@/pages/Login";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});

function abrir() {
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  );
}

function entrarCom(email: string, senha: string) {
  fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: senha } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("Login", () => {
  beforeEach(() => {
    // jsdom não tem matchMedia (movimento reduzido).
    window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia;
    reiniciarAuthFalso();
  });

  it("mostra o formulário, sem erro", () => {
    abrir();
    expect(screen.getByLabelText("E-mail")).toBeInTheDocument();
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("entra com o e-mail e a senha digitados e não mostra erro", async () => {
    authFalso.login.mockResolvedValue({ success: true });
    abrir();
    entrarCom("user@exemplo.invalid", "123456");
    expect(authFalso.login).toHaveBeenCalledWith("user@exemplo.invalid", "123456");
    await waitFor(() => expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("com e-mail ou senha errados, avisa e deixa tentar de novo", async () => {
    authFalso.login.mockResolvedValue({ success: false });
    abrir();
    entrarCom("user@exemplo.invalid", "errada");
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  });

  it("se a chamada falha, avisa que não foi possível entrar, sem culpar a senha", async () => {
    authFalso.login.mockRejectedValue(new Error("rede fora"));
    abrir();
    entrarCom("user@exemplo.invalid", "123456");
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível entrar agora");
  });
});
