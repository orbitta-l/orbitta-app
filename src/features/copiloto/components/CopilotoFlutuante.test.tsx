import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter, Link, Route, Routes } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { reiniciarAuthFalso } from "@/testes/authFalso";
import { CopilotoProvider, useCopiloto } from "../CopilotoProvider";
import { BolaDoCopiloto } from "./BolaDoCopiloto";
import { PainelDoCopiloto } from "./PainelDoCopiloto";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});

const perguntar = vi.fn();
vi.mock("../api", () => ({ perguntar: (...a: unknown[]) => perguntar(...a) }));

function CampoDaPagina() {
  const { abrir } = useCopiloto();
  return (
    <>
      <button type="button" onClick={() => abrir("Quem está com avaliação pendente?")}>
        Perguntar pela página
      </button>
      <Link to="/lider/time">Ir para o time</Link>
    </>
  );
}

function montar(rota = "/lider") {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <TooltipProvider>
        <CopilotoProvider>
          <Routes>
            <Route path="*" element={<CampoDaPagina />} />
          </Routes>
          <BolaDoCopiloto />
          <PainelDoCopiloto />
        </CopilotoProvider>
      </TooltipProvider>
    </MemoryRouter>,
  );
}

const RESPOSTA = {
  intencao: "quem_sabe",
  sem_dados: false,
  afirmacoes: [{ texto: "Carla usou Jest em 4 cards.", links: [{ rotulo: "Carla Mendes · Jest no card VEGA-17", url: "https://vega/browse/VEGA-17", pessoaId: "p-carla" }] }],
};

describe("Copiloto flutuante", () => {
  beforeEach(() => {
    reiniciarAuthFalso();
    perguntar.mockReset();
    perguntar.mockResolvedValue(RESPOSTA);
  });

  it("a bola com o símbolo aparece para o líder nas telas do líder", () => {
    montar("/lider/time");
    const bola = screen.getByRole("button", { name: "Abrir o copiloto" });
    expect(bola.querySelector("img")).toHaveAttribute("src", "/logobr.png");
  });

  it("a bola não aparece para quem não é líder, nem na avaliação comportamental", () => {
    reiniciarAuthFalso({ perfis: ["liderado"] });
    const { unmount } = montar("/liderado");
    expect(screen.queryByRole("button", { name: "Abrir o copiloto" })).not.toBeInTheDocument();
    unmount();

    reiniciarAuthFalso();
    montar("/lider/avaliacoes/p-carla");
    expect(screen.queryByRole("button", { name: "Abrir o copiloto" })).not.toBeInTheDocument();
  });

  it("clicar na bola abre o painel com as sugestões; uma sugestão responde com os links das fontes", async () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Abrir o copiloto" }));
    const painel = await screen.findByRole("dialog", { name: "Copiloto" });
    fireEvent.click(within(painel).getByRole("button", { name: "Quem pode ajudar em testes?" }));
    expect(await within(painel).findByText("Carla usou Jest em 4 cards.")).toBeInTheDocument();
    expect(within(painel).getByRole("link", { name: /VEGA-17/ })).toHaveAttribute("href", "https://vega/browse/VEGA-17");
    expect(within(painel).getByRole("link", { name: /ficha de Carla Mendes/i })).toHaveAttribute("href", "/lider/time/p-carla");
    expect(perguntar).toHaveBeenCalledWith("Quem pode ajudar em testes?", []);
    expect(within(painel).getByText("A conversa não é guardada.")).toBeInTheDocument();
  });

  it("a página abre o mesmo painel já com a pergunta, e a conversa continua ao navegar", async () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Perguntar pela página" }));
    const painel = await screen.findByRole("dialog", { name: "Copiloto" });
    expect(await within(painel).findByText("Carla usou Jest em 4 cards.")).toBeInTheDocument();
    expect(perguntar).toHaveBeenCalledWith("Quem está com avaliação pendente?", []);

    const campo = within(painel).getByRole("textbox", { name: "Pergunta ao copiloto" });
    fireEvent.change(campo, { target: { value: "E em React?" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(() => expect(perguntar).toHaveBeenCalledTimes(2));
    expect(perguntar.mock.calls[1][1]).toEqual([{ pergunta: "Quem está com avaliação pendente?", resposta: "Carla usou Jest em 4 cards." }]);
  });

  it("Nova conversa limpa as mensagens e o histórico", async () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Perguntar pela página" }));
    const painel = await screen.findByRole("dialog", { name: "Copiloto" });
    await within(painel).findByText("Carla usou Jest em 4 cards.");
    fireEvent.click(within(painel).getByRole("button", { name: "Nova conversa" }));
    expect(within(painel).queryByText("Carla usou Jest em 4 cards.")).not.toBeInTheDocument();
    fireEvent.click(within(painel).getByRole("button", { name: "Quem pode ajudar em testes?" }));
    await waitFor(() => expect(perguntar).toHaveBeenCalledTimes(2));
    expect(perguntar.mock.calls[1][1]).toEqual([]);
  });

  it("Esc fecha o painel", async () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Abrir o copiloto" }));
    const painel = await screen.findByRole("dialog", { name: "Copiloto" });
    fireEvent.keyDown(painel, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Copiloto" })).not.toBeInTheDocument());
  });

  it("erro mostra a mensagem e Tentar de novo", async () => {
    perguntar.mockRejectedValueOnce(new Error("O copiloto está ocupado."));
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Perguntar pela página" }));
    const painel = await screen.findByRole("dialog", { name: "Copiloto" });
    expect(await within(painel).findByText("O copiloto está ocupado.")).toBeInTheDocument();
    fireEvent.click(within(painel).getByRole("button", { name: "Tentar de novo" }));
    expect(await within(painel).findByText("Carla usou Jest em 4 cards.")).toBeInTheDocument();
  });
});
