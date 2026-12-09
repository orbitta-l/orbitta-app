import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AvatarDaPessoa } from "./AvatarDaPessoa";

describe("AvatarDaPessoa", () => {
  it("sem foto, mostra as iniciais", () => {
    render(<AvatarDaPessoa nome="Joana Souza" />);
    expect(screen.getByText("JS")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("com foto, mostra a imagem com o nome", () => {
    render(<AvatarDaPessoa nome="Joana Souza" foto="https://exemplo.invalid/j.webp" />);
    expect(screen.getByRole("img", { name: "Joana Souza" })).toHaveAttribute("src", "https://exemplo.invalid/j.webp");
    expect(screen.queryByText("JS")).not.toBeInTheDocument();
  });

  it("se a imagem falha, volta para as iniciais", () => {
    render(<AvatarDaPessoa nome="Joana Souza" foto="https://exemplo.invalid/j.webp" />);
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByText("JS")).toBeInTheDocument();
  });
});
