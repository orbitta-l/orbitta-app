import { render, screen, fireEvent, within } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { authFalso, reiniciarAuthFalso } from "@/testes/authFalso";
import { Sidebar } from "./Sidebar";

vi.mock("@/context/AuthContext", async () => {
  const { useAuthFalso } = await import("@/testes/authFalso");
  return { useAuth: useAuthFalso };
});

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

const fotoFalsa = { caminho: null as string | null };
vi.mock("@/features/perfil/api", () => ({
  caminhoDaMinhaFoto: vi.fn(async () => fotoFalsa.caminho),
  urlsDasFotos: vi.fn(async (caminhos: string[]) => Object.fromEntries(caminhos.map((c) => [c, `https://exemplo.invalid/${c}`]))),
  enviarFoto: vi.fn(),
  removerFoto: vi.fn(),
}));

let clienteDeConsulta = new QueryClient();

function renderizar(props: Parameters<typeof Sidebar>[0], rota = "/lider") {
  clienteDeConsulta = new QueryClient();
  const arvore = (p: Parameters<typeof Sidebar>[0]) => (
    <QueryClientProvider client={clienteDeConsulta}>
    <MemoryRouter initialEntries={[rota]}>
      <TooltipProvider>
        <Routes>
          <Route path="/" element={<p>Página inicial</p>} />
          <Route path="*" element={<Sidebar {...p} />} />
        </Routes>
      </TooltipProvider>
    </MemoryRouter>
    </QueryClientProvider>
  );
  const r = render(arvore(props));
  return { ...r, rerenderizar: (p: Parameters<typeof Sidebar>[0]) => r.rerender(arvore(p)) };
}

describe("Sidebar recolhível", () => {
  beforeEach(() => reiniciarAuthFalso());

  it("expandida mostra os rótulos dos itens e o Sair no rodapé", () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() });
    expect(screen.getByText("Início")).toBeInTheDocument();
    expect(screen.getByText("Time")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toHaveTextContent("Sair");
    expect(screen.getByRole("button", { name: "Tema escuro" })).toHaveTextContent("Tema escuro");
  });

  it("Sair encerra a sessão e volta para a página inicial", async () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() });
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(authFalso.logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Página inicial")).toBeInTheDocument();
  });

  it("mesmo se a saída falhar no servidor, volta para a página inicial", async () => {
    authFalso.logout.mockRejectedValueOnce(new Error("rede fora"));
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() });
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(await screen.findByText("Página inicial")).toBeInTheDocument();
  });

  it("compacta mostra só ícones, com nome acessível em cada item", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() });
    expect(screen.queryByText("Início")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("href", "/lider");
    expect(screen.getByRole("link", { name: "Time" })).toHaveAttribute("href", "/lider/time");
  });

  it("compacta traz só os ícones das opções, o tema e o Sair: sem perfil e sem logotipo", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() });
    const barra = screen.getByRole("complementary");
    expect(within(barra).queryByText("AL")).not.toBeInTheDocument();
    expect(within(barra).queryByRole("img", { name: "ORBITTA" })).not.toBeInTheDocument();
    expect(within(barra).getAllByRole("link")).toHaveLength(6);
    expect(within(barra).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Tema escuro", "Sair"]);
  });

  it("menu do líder na ordem: Início, Time, Avaliações, Desempenho, Álbum de talentos, Configurações", () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() });
    const menu = screen.getByRole("navigation", { name: "Menu principal" });
    expect(within(menu).getAllByRole("link").map((l) => l.textContent?.trim())).toEqual([
      "Início",
      "Time",
      "Avaliações",
      "Desempenho",
      "Álbum de talentos",
      "Configurações",
    ]);
  });

  it("Avaliações mostra o contador de pendentes, também na barra recolhida", () => {
    const { rerenderizar } = renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn(), contadores: { "/lider/avaliacoes": 2 } });
    expect(screen.getByRole("link", { name: "Avaliações, 2 pendentes" })).toBeInTheDocument();
    rerenderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn(), contadores: { "/lider/avaliacoes": 1 } });
    expect(screen.getByRole("link", { name: "Avaliações, 1 pendente" })).toBeInTheDocument();
  });

  it("o botão de expandir fica fora da pílula recolhida, logo acima dela", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() });
    const botao = screen.getByRole("button", { name: "Expandir menu" });
    expect(within(screen.getByRole("complementary")).queryByRole("button", { name: "Expandir menu" })).not.toBeInTheDocument();
    expect(botao.compareDocumentPosition(screen.getByRole("complementary")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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

  it("a gaveta do celular não tem botão de alternar, mas tem Sair, que fecha a gaveta", async () => {
    const aoNavegar = vi.fn();
    renderizar({ modo: "gaveta", aoNavegar });
    expect(screen.queryByRole("button", { name: /menu$/ })).not.toBeInTheDocument();
    expect(screen.getByText("Início")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(aoNavegar).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Página inicial")).toBeInTheDocument();
  });
});

describe("Barra do RH", () => {
  beforeEach(() => reiniciarAuthFalso({ pessoa: { id: "p3", nome: "Rita Alves", email: "rita@nebula.example" }, perfis: ["rh"] }));

  it("mostra o menu do RH, nesta ordem", () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() }, "/rh");
    const menu = screen.getByRole("navigation", { name: "Menu principal" });
    expect(within(menu).getAllByRole("link").map((l) => [l.textContent?.trim(), l.getAttribute("href")])).toEqual([
      ["Visão geral", "/rh"],
      ["Documentos", "/rh/documentos"],
      ["Conferência", "/rh/conferencia"],
      ["Cargos e modelos", "/rh/cargos"],
      ["Líderes", "/rh/lideres"],
    ]);
  });

  it("o cartão da conta mostra o nome da empresa", () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() }, "/rh");
    expect(within(screen.getByRole("complementary")).getByText("Nebula Tech")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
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

  it("usa a foto salva quando existe, sem as iniciais", async () => {
    fotoFalsa.caminho = "e1/p2.webp";
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() }, "/liderado");
    const foto = await within(cartao()).findByRole("img", { name: "Joana Souza" });
    expect(foto).toHaveAttribute("src", "https://exemplo.invalid/e1/p2.webp");
    expect(within(cartao()).queryByText("JS")).not.toBeInTheDocument();
    fotoFalsa.caminho = null;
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

describe("Foto de perfil na barra", () => {
  beforeEach(() => {
    reiniciarAuthFalso();
    fotoFalsa.caminho = null;
  });

  it("o cartão do líder abre a troca de foto", async () => {
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() });
    fireEvent.click(screen.getByRole("button", { name: "Trocar foto de perfil" }));
    expect(await screen.findByRole("dialog", { name: "Foto de perfil" })).toBeInTheDocument();
  });

  it("mostra a foto salva no cartão do liderado", async () => {
    fotoFalsa.caminho = "e1/p2.webp";
    reiniciarAuthFalso({ pessoa: { id: "p2", nome: "Joana Souza", email: "joana.souza@nebula.example" }, perfis: ["liderado"] });
    renderizar({ modo: "fixa", recolhida: false, aoAlternar: vi.fn() }, "/liderado");
    const foto = await screen.findByRole("img", { name: "Joana Souza" });
    expect(foto).toHaveAttribute("src", "https://exemplo.invalid/e1/p2.webp");
    expect(screen.getByRole("button", { name: "Trocar foto de perfil" })).toBeInTheDocument();
  });

  it("a barra recolhida não tem o botão de foto", () => {
    renderizar({ modo: "fixa", recolhida: true, aoAlternar: vi.fn() });
    expect(screen.queryByRole("button", { name: "Trocar foto de perfil" })).not.toBeInTheDocument();
  });
});
