import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { SinoNotificacoes } from "./SinoNotificacoes";

const marcar = vi.fn();
let lista = [
  { id: "n1", tipo: "autoavaliacao_concluida", titulo: "Ana concluiu a autoavaliação", texto: "Ana concluiu a autoavaliação. Faça a sua avaliação.", link: "/lider/avaliacoes/ana", criada_em: "2026-12-09T10:00:00Z", lida_em: null },
  { id: "n2", tipo: "avaliacoes_da_semana", titulo: "Avaliações desta semana", texto: "2 avaliações abrem nos próximos 7 dias.", link: "/lider/avaliacoes", criada_em: "2026-12-08T10:00:00Z", lida_em: "2026-12-08T11:00:00Z" },
];

vi.mock("./hooks", () => ({
  useNotificacoes: () => ({ data: lista }),
  useMarcarComoLida: () => ({ mutate: (ids: string[]) => marcar(ids) }),
}));

function renderizar() {
  render(
    <MemoryRouter initialEntries={["/lider"]}>
      <Routes>
        <Route path="/lider" element={<SinoNotificacoes />} />
        <Route path="/lider/avaliacoes/:id" element={<p>Tela de avaliação</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Sino de notificações", () => {
  beforeEach(() => marcar.mockReset());

  it("mostra o contador de não lidas no nome acessível", () => {
    renderizar();
    expect(screen.getByRole("button", { name: "Notificações, 1 não lida" })).toBeInTheDocument();
  });

  it("abrir uma notificação marca como lida e leva à tela certa", async () => {
    renderizar();
    fireEvent.click(screen.getByRole("button", { name: /Notificações/ }));
    fireEvent.click(await screen.findByRole("link", { name: /Ana concluiu a autoavaliação/ }));
    expect(marcar).toHaveBeenCalledWith(["n1"]);
    expect(await screen.findByText("Tela de avaliação")).toBeInTheDocument();
  });

  it("marcar todas como lidas envia só as não lidas", async () => {
    renderizar();
    fireEvent.click(screen.getByRole("button", { name: /Notificações/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Marcar todas como lidas" }));
    expect(marcar).toHaveBeenCalledWith(["n1"]);
  });

  it("sem notificações, diz que está tudo em dia", async () => {
    lista = [];
    renderizar();
    expect(screen.getByRole("button", { name: "Notificações" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Notificações" }));
    await waitFor(() => expect(screen.getByText("Nenhuma notificação por enquanto.")).toBeInTheDocument());
  });
});
