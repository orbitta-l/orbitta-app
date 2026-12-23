import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { authFalso, reiniciarAuthFalso } from "@/testes/authFalso";
import SemCadastro from "./SemCadastro";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

function abrir() {
  render(
    <MemoryRouter initialEntries={["/sem-cadastro"]}>
      <Routes>
        <Route path="/" element={<p>Página inicial</p>} />
        <Route path="/lider" element={<p>Área do líder</p>} />
        <Route path="/sem-cadastro" element={<SemCadastro />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Conta sem cadastro", () => {
  beforeEach(() => {
    // jsdom não tem matchMedia (movimento reduzido).
    window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia;
    reiniciarAuthFalso({ pessoa: null, perfis: [], empresa: null, destinoInicial: "/sem-cadastro" });
  });

  it("orienta a falar com o RH e deixa sair", async () => {
    abrir();
    expect(screen.getByText(/Fale com o RH/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(authFalso.logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Página inicial")).toBeInTheDocument();
  });

  it("numa falha ao carregar, oferece tentar de novo em vez de mandar ao RH", () => {
    authFalso.estado.erroSessao = true;
    abrir();
    expect(screen.queryByText(/Fale com o RH/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(authFalso.recarregarSessao).toHaveBeenCalledTimes(1);
  });

  it("quem tem cadastro vai para a própria área", () => {
    authFalso.estado.destinoInicial = "/lider";
    abrir();
    expect(screen.getByText("Área do líder")).toBeInTheDocument();
  });

  it("sem login, vai para a página inicial", () => {
    authFalso.estado.isAuthenticated = false;
    abrir();
    expect(screen.getByText("Página inicial")).toBeInTheDocument();
  });
});
