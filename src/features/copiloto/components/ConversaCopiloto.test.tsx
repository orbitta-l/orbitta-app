import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ConversaCopiloto } from "./ConversaCopiloto";

const perguntar = vi.fn();
vi.mock("../api", () => ({ perguntar: (...a: unknown[]) => perguntar(...a) }));

function abrir(perguntaInicial: string, aoFechar = vi.fn()) {
  return render(
    <MemoryRouter>
      <ConversaCopiloto perguntaInicial={perguntaInicial} aoFechar={aoFechar} />
    </MemoryRouter>,
  );
}

describe("ConversaCopiloto", () => {
  beforeEach(() => {
    perguntar.mockReset();
    perguntar.mockResolvedValue({
      intencao: "quem_sabe",
      sem_dados: false,
      afirmacoes: [{ texto: "Carla usou Jest em 4 cards.", links: [{ rotulo: "Carla Mendes · Jest no card VEGA-17", url: "https://vega/browse/VEGA-17", pessoaId: "p-carla" }] }],
    });
  });

  it("envia a pergunta inicial e mostra a resposta com os links das fontes", async () => {
    abrir("Quem pode ajudar em testes?");
    expect(await screen.findByText("Carla usou Jest em 4 cards.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /VEGA-17/ })).toHaveAttribute("href", "https://vega/browse/VEGA-17");
    expect(screen.getByRole("link", { name: /ficha de Carla Mendes/i })).toHaveAttribute("href", "/lider/time/p-carla");
    expect(perguntar).toHaveBeenCalledWith("Quem pode ajudar em testes?", []);
    expect(screen.getByText("A conversa não é guardada.")).toBeInTheDocument();
  });

  it("manda o histórico só da própria conversa e, ao fechar e abrir de novo, começa do zero", async () => {
    const { unmount } = abrir("Primeira?");
    await screen.findByText("Carla usou Jest em 4 cards.");
    const campo = screen.getByRole("textbox", { name: "Pergunta ao copiloto" });
    fireEvent.change(campo, { target: { value: "Segunda?" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(() => expect(perguntar).toHaveBeenCalledTimes(2));
    expect(perguntar.mock.calls[1][1]).toEqual([{ pergunta: "Primeira?", resposta: "Carla usou Jest em 4 cards." }]);

    unmount();
    abrir("Nova conversa?");
    await waitFor(() => expect(perguntar).toHaveBeenCalledTimes(3));
    expect(perguntar.mock.calls[2][1]).toEqual([]);
  });

  it("erro mostra mensagem e Tentar de novo", async () => {
    perguntar.mockRejectedValueOnce(new Error("O copiloto está ocupado."));
    abrir("Pergunta?");
    expect(await screen.findByText("O copiloto está ocupado.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Carla usou Jest em 4 cards.")).toBeInTheDocument();
  });
});
