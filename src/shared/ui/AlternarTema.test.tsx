import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProvedorDeTema } from "./ProvedorDeTema";
import { AlternarTema } from "./AlternarTema";

beforeAll(() => {
  // jsdom não tem matchMedia; o sistema "prefere claro".
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia;
});

function montar(compacta = false) {
  return render(
    <ProvedorDeTema>
      <TooltipProvider>
        <AlternarTema compacta={compacta} />
      </TooltipProvider>
    </ProvedorDeTema>,
  );
}

describe("AlternarTema", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
  });

  it("começa no tema do sistema e troca para o escuro, guardando a escolha", async () => {
    montar();
    const botao = await screen.findByRole("button", { name: "Tema escuro" });
    expect(botao).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(botao);
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(localStorage.getItem("orbitta-tema")).toBe("dark");
    expect(screen.getByRole("button", { name: "Tema escuro" })).toHaveAttribute("aria-pressed", "true");
  });

  it("volta para o claro", async () => {
    localStorage.setItem("orbitta-tema", "dark");
    montar();
    fireEvent.click(await screen.findByRole("button", { name: "Tema escuro" }));
    await waitFor(() => expect(document.documentElement).not.toHaveClass("dark"));
    expect(localStorage.getItem("orbitta-tema")).toBe("light");
  });

  it("na barra recolhida mostra só o ícone, com nome acessível", async () => {
    montar(true);
    const botao = await screen.findByRole("button", { name: "Tema escuro" });
    expect(botao).not.toHaveTextContent("Tema escuro");
  });
});
