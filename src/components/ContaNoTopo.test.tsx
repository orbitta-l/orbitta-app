import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { authFalso, reiniciarAuthFalso } from "@/testes/authFalso";
import { ContaNoTopo } from "./ContaNoTopo";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

describe("ContaNoTopo (saída das áreas com barra lateral)", () => {
  beforeEach(() => reiniciarAuthFalso());

  it("mostra o nome da pessoa e o botão Sair", async () => {
    render(
      <MemoryRouter initialEntries={["/lider"]}>
        <Routes>
          <Route path="/" element={<p>Página inicial</p>} />
          <Route path="/lider" element={<ContaNoTopo />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Ana Lima")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(authFalso.logout).toHaveBeenCalledTimes(1);
    // Volta para a página inicial (rota de verdade, sem simular a navegação).
    expect(await screen.findByText("Página inicial")).toBeInTheDocument();
  });

  it("mesmo se a saída falhar no servidor, volta para a página inicial", async () => {
    authFalso.logout.mockRejectedValueOnce(new Error("rede fora"));
    render(
      <MemoryRouter initialEntries={["/lider"]}>
        <Routes>
          <Route path="/" element={<p>Página inicial</p>} />
          <Route path="/lider" element={<ContaNoTopo />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(await screen.findByText("Página inicial")).toBeInTheDocument();
  });

  it("compacto (celular): só o ícone, com nome acessível", () => {
    render(
      <MemoryRouter>
        <ContaNoTopo compacto />
      </MemoryRouter>,
    );
    expect(screen.queryByText("Ana Lima")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });
});
