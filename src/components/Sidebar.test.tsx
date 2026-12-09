import { render, screen, fireEvent, within } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { authFalso, reiniciarAuthFalso } from "@/testes/authFalso";
import { Sidebar } from "./Sidebar";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

function renderizar(props: Parameters<typeof Sidebar>[0], rota = "/lider") {
  const arvore = (p: Parameters<typeof Sidebar>[0]) => (
    <MemoryRouter initialEntries={[rota]}>
      <TooltipProvider>
        <Sidebar {...p} />
      </TooltipProvider>
    </MemoryRouter>
  );
  const r = render(arvore(props));
  return { ...r, rerenderizar: (p: Parameters<typeof Sidebar>[0]) => r.rerender(arvore(p)) };
}

describe("Sidebar recolhível", () => {
  beforeEach(() => reiniciarAuthFalso());

  it("expandida mostra os rótulos dos itens", () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() });
    expect(screen.getByText("Painel")).toBeInTheDocument();
    expect(screen.getByText("Time")).toBeInTheDocument();
    expect(screen.getByText("Sair")).toBeInTheDocument();
  });

  it("compacta mostra só ícones, com nome acessível em cada item", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() });
    expect(screen.queryByText("Painel")).not.toBeInTheDocument();
    expect(screen.queryByText("Time")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Painel" })).toHaveAttribute("href", "/lider");
    expect(screen.getByRole("link", { name: "Time" })).toHaveAttribute("href", "/lider/time");
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("compacta traz só os ícones das opções: sem perfil e sem logotipo", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() });
    expect(screen.queryByText("AL")).not.toBeInTheDocument();
    expect(screen.queryByText("Ana Lima")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "ORBITTA" })).not.toBeInTheDocument();
    // Opções do perfil + Sair + o botão de expandir, nada além.
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Expandir menu", "Sair"]);
  });

  it("o botão de alternar avisa o estado e chama aoAlternar", () => {
    const aoAlternar = vi.fn();
    const { rerenderizar } = renderizar({ modo: "fixa", recolhida: false, aoAlternar });
    const botao = screen.getByRole("button", { name: "Recolher menu" });
    expect(botao).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(botao);
    expect(aoAlternar).toHaveBeenCalledTimes(1);

    rerenderizar({ modo: "fixa", recolhida: true, aoAlternar });
    expect(screen.getByRole("button", { name: "Expandir menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("Sair continua chamando logout no modo compacto", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() });
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(authFalso.logout).toHaveBeenCalledTimes(1);
  });

  it("a gaveta do celular não tem botão de alternar", () => {
    renderizar({ modo: "gaveta" });
    expect(screen.queryByRole("button", { name: /menu$/ })).not.toBeInTheDocument();
    expect(screen.getByText("Painel")).toBeInTheDocument();
  });
});

describe("Cartão do liderado", () => {
  beforeEach(() =>
    reiniciarAuthFalso({
      pessoa: { id: "p2", nome: "Joana Souza", email: "joana.souza@nebula.example" },
      perfis: ["liderado"],
    }),
  );

  function cartao() {
    return screen.getByRole("region", { name: "Joana Souza" });
  }

  it("mostra iniciais, nome, traço, perfil e e-mail, nesta ordem", () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() }, "/liderado");
    const c = cartao();
    const textos = Array.from(c.querySelectorAll("[data-parte]")).map((el) => el.getAttribute("data-parte"));
    expect(textos).toEqual(["foto", "nome", "traco", "perfil", "email"]);
    expect(within(c).getByText("JS")).toBeInTheDocument();
    expect(within(c).getByText("Liderado")).toBeInTheDocument();
    expect(within(c).getByText("joana.souza@nebula.example")).toBeInTheDocument();
  });

  it("usa a foto quando existe, sem as iniciais", () => {
    reiniciarAuthFalso({
      pessoa: { id: "p2", nome: "Joana Souza", email: "joana.souza@nebula.example" },
      perfis: ["liderado"],
      profile: { avatar_url: "https://exemplo.invalid/joana.png" },
    });
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() }, "/liderado");
    const foto = within(cartao()).getByRole("img", { name: "Joana Souza" });
    expect(foto).toHaveAttribute("src", "https://exemplo.invalid/joana.png");
    expect(within(cartao()).queryByText("JS")).not.toBeInTheDocument();
  });

  it("não aparece na barra recolhida", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() }, "/liderado");
    expect(screen.queryByRole("region", { name: "Joana Souza" })).not.toBeInTheDocument();
    expect(screen.queryByText("joana.souza@nebula.example")).not.toBeInTheDocument();
  });

  it("não muda a barra do líder", () => {
    reiniciarAuthFalso();
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() }, "/lider");
    expect(screen.queryByRole("region", { name: "Ana Lima" })).not.toBeInTheDocument();
    expect(screen.getByText("Ana Lima")).toBeInTheDocument();
  });
});
