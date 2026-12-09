import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TrilhaEspacial } from "./TrilhaEspacial";

let reduzido = false;
beforeEach(() => {
  reduzido = false;
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: q.includes("reduce") ? reduzido : false,
    media: q,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

const etapas = [
  { id: "e1", tecnologia: "Node.js", status: "comprovada", passo: "comprovar", prioridade: 1, comprovada_em: "2026-11-20T10:00:00-03:00", criado_em: "2026-09-01T10:00:00-03:00" },
  { id: "e2", tecnologia: "JWT", status: "ativa", passo: "praticar", prioridade: 1, comprovada_em: null, criado_em: "2026-09-10T10:00:00-03:00" },
  { id: "e3", tecnologia: "OpenAPI", status: "ativa", passo: "entender", prioridade: 2, comprovada_em: null, criado_em: "2026-09-12T10:00:00-03:00" },
];
const conquistas = { acesas: 5, etapasComprovadas: 1, desafiosSuperados: 2 };

function renderizar(props: Partial<Parameters<typeof TrilhaEspacial>[0]> = {}) {
  return render(
    <MemoryRouter>
      <TrilhaEspacial nome="Joana" etapas={etapas} conquistas={conquistas} autoavaliacaoPendente={false} {...props} />
    </MemoryRouter>,
  );
}

describe("TrilhaEspacial", () => {
  it("cada etapa é um link para a trilha, com o estado em texto", () => {
    renderizar();
    const svg = screen.getByRole("group", { name: "Sua trilha" });
    expect(svg).toBeInTheDocument();
    for (const nome of ["Node.js, etapa comprovada", "JWT, etapa atual: Praticar", "OpenAPI, próxima etapa"]) {
      const links = screen.getAllByRole("link", { name: nome });
      expect(links[0]).toHaveAttribute("href", "/liderado/trilha");
    }
  });

  it("mostra a saudação e as conquistas, sem nível nem porcentagem", () => {
    renderizar();
    expect(screen.getByRole("heading", { name: "Olá, Joana" })).toBeInTheDocument();
    expect(screen.getByText(/competências e tecnologias com evidência/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/%|nível/i);
  });

  it("com a autoavaliação pendente, oferece começar", () => {
    renderizar({ autoavaliacaoPendente: true });
    expect(screen.getByRole("link", { name: /Começar a autoavaliação/ })).toHaveAttribute("href", "/liderado/autoavaliacao");
  });

  it("sem etapas, explica de onde a trilha vem e leva a Meus cards", () => {
    renderizar({ etapas: [] });
    expect(screen.getByText(/Sua trilha aparece quando um card pedir mais esforço/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Meus cards/ })).toHaveAttribute("href", "/liderado/cards");
  });

  it("o foguete viaja até a etapa atual; com reduzir movimento, fica parado", () => {
    const { container, unmount } = renderizar();
    expect(container.querySelector("animateMotion")).not.toBeNull();
    unmount();
    reduzido = true;
    const parado = renderizar();
    expect(parado.container.querySelector("animateMotion")).toBeNull();
    expect(parado.container.querySelector("[data-parte='foguete']")).not.toBeNull();
  });
});
