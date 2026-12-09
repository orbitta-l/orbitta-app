import { render, screen, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { RotaConfiguracao } from "./RotaConfiguracao";
import type { Passo } from "../progresso";

const passos: Passo[] = [
  { id: "documentos", numero: 1, titulo: "Documentos", rota: "/rh/documentos", situacao: "concluido", resumo: "2 lidos" },
  { id: "conferencia", numero: 2, titulo: "Conferência", rota: "/rh/conferencia", situacao: "atual", resumo: "a conferir" },
  { id: "modelos", numero: 3, titulo: "Cargos e modelos", rota: "/rh/cargos", situacao: "pendente", resumo: "nenhum cargo" },
  { id: "lideres", numero: 4, titulo: "Líderes", rota: "/rh/lideres", situacao: "pendente", resumo: "nenhum convidado" },
];

function renderizar() {
  return render(
    <MemoryRouter>
      <RotaConfiguracao passos={passos} />
    </MemoryRouter>,
  );
}

describe("RotaConfiguracao", () => {
  it("cada passo é um link para a sua tela", () => {
    renderizar();
    const lista = screen.getByRole("list");
    const links = within(lista).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/rh/documentos", "/rh/conferencia", "/rh/cargos", "/rh/lideres"]);
  });

  it("marca o passo atual e mostra a ação dele", () => {
    renderizar();
    const atual = screen.getByRole("link", { current: "step" });
    expect(atual).toHaveAttribute("href", "/rh/conferencia");
    expect(within(atual).getByText("Fazer a conferência")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { current: "step" })).toHaveLength(1);
  });

  it("indica os passos concluídos", () => {
    renderizar();
    const concluido = screen.getAllByRole("link")[0];
    expect(within(concluido).getByLabelText("Concluído")).toBeInTheDocument();
  });
});
