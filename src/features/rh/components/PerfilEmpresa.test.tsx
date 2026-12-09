import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { authFalso, reiniciarAuthFalso } from "@/testes/authFalso";
import { PerfilEmpresa } from "./PerfilEmpresa";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

const PESSOA_RH = { id: "p1", nome: "Bruna Reis", email: "bruna@nebula.example" };

function renderizar() {
  render(
    <MemoryRouter initialEntries={["/rh"]}>
      <Routes>
        <Route path="/" element={<p>Página inicial</p>} />
        <Route path="/rh" element={<PerfilEmpresa />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("PerfilEmpresa", () => {
  beforeEach(() => reiniciarAuthFalso({ pessoa: PESSOA_RH, perfis: ["rh"] }));

  it("mostra a empresa, a pessoa e o e-mail, sem precisar abrir menu", () => {
    renderizar();
    expect(screen.getByText("Nebula Tech")).toBeInTheDocument();
    expect(screen.getByText("Bruna Reis")).toBeInTheDocument();
    expect(screen.getByText("bruna@nebula.example")).toBeInTheDocument();
  });

  it("o botão Sair fica visível e encerra a sessão", async () => {
    renderizar();
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(authFalso.logout).toHaveBeenCalledTimes(1);
    // Volta para a página inicial (rota de verdade, sem simular a navegação).
    expect(await screen.findByText("Página inicial")).toBeInTheDocument();
  });

  it("só mostra atalho para outra área quando a pessoa tem o perfil", () => {
    renderizar();
    expect(screen.queryByRole("link", { name: /Painel do líder/ })).not.toBeInTheDocument();
  });

  it("com o perfil de líder, mostra o atalho para o painel", () => {
    reiniciarAuthFalso({ pessoa: PESSOA_RH, perfis: ["rh", "lider"] });
    renderizar();
    expect(screen.getByRole("link", { name: /Painel do líder/ })).toHaveAttribute("href", "/lider");
  });
});
