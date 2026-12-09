import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { authFalso, reiniciarAuthFalso } from "@/testes/authFalso";
import { PerfilEmpresa } from "./PerfilEmpresa";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  const { authFalso: falso } = await import("@/testes/authFalso");
  return { ...actual, useNavigate: () => falso.navigate };
});

const PESSOA_RH = { id: "p1", nome: "Bruna Reis", email: "bruna@nebula.example" };

function renderizar() {
  render(
    <MemoryRouter>
      <PerfilEmpresa />
    </MemoryRouter>,
  );
  return screen.getByRole("button", { name: /Nebula Tech/ });
}

function abrirMenu() {
  // O Radix abre o menu no pointerdown (com botão principal) ou pelo teclado.
  fireEvent.keyDown(renderizar(), { key: "Enter" });
}

describe("PerfilEmpresa", () => {
  beforeEach(() => reiniciarAuthFalso({ pessoa: PESSOA_RH, perfis: ["rh"] }));

  it("mostra a empresa e a pessoa no gatilho", () => {
    expect(renderizar()).toHaveTextContent("Bruna Reis");
  });

  it("abre com o e-mail e o botão Sair, que encerra a sessão", async () => {
    abrirMenu();
    expect(await screen.findByText("bruna@nebula.example")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Sair" }));
    await waitFor(() => expect(authFalso.logout).toHaveBeenCalledTimes(1));
    expect(authFalso.navigate).toHaveBeenCalledWith("/");
    // Abre o menu e espera o clique: nesta máquina, sob carga, passa de 5 s.
  }, 15_000);

  it("só mostra atalho para outra área quando a pessoa tem o perfil", async () => {
    abrirMenu();
    await screen.findByText("bruna@nebula.example");
    expect(screen.queryByRole("menuitem", { name: /Painel do líder/ })).not.toBeInTheDocument();
  });

  it("com o perfil de líder, mostra o atalho para o painel", async () => {
    reiniciarAuthFalso({ pessoa: PESSOA_RH, perfis: ["rh", "lider"] });
    abrirMenu();
    expect(await screen.findByRole("menuitem", { name: /Painel do líder/ })).toBeInTheDocument();
  });
});
