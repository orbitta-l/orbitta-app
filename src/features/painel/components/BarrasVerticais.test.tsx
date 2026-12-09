import { render, screen, fireEvent, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { BarrasVerticais } from "./GraficosFiltraveis";

const series = [
  { chave: "comprovaram", nome: "Comprovaram com trabalho", serie: 1 as const },
  { chave: "declararam", nome: "Declararam na autoavaliação", serie: 2 as const },
];
const pessoas = (n: number) => `${n} ${n === 1 ? "pessoa" : "pessoas"}`;
const muitas = Array.from({ length: 36 }, (_, i) => ({ rotulo: `Competência ${String(i + 1).padStart(2, "0")}`, comprovaram: i % 3, declararam: i % 2 }));

beforeAll(() => {
  // jsdom não tem matchMedia (movimento reduzido) nem ResizeObserver (Recharts).
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
});

describe("BarrasVerticais com muitas categorias", () => {
  it("vira barras deitadas, em ordem, com as 10 primeiras e o botão para ver todas", () => {
    render(<BarrasVerticais dados={muitas} series={series} estado="ativo" formatar={pessoas} rotuloDaLinha="Competência" vazio="-" />);
    const barras = screen.getAllByRole("img");
    expect(barras).toHaveLength(10);
    // Maior soma primeiro: 2 comprovaram + 1 declarou = 3 pessoas (i = 5, 11, 17...).
    expect(barras[0]).toHaveAccessibleName("Competência 06: Comprovaram com trabalho, 2 pessoas; Declararam na autoavaliação, 1 pessoa");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar todas (36)" }));
    expect(screen.getAllByRole("img")).toHaveLength(36);
    expect(screen.getByRole("button", { name: "Mostrar só as 10 primeiras" })).toHaveAttribute("aria-expanded", "true");
  });

  it("com poucas categorias, continua em barras verticais", () => {
    const { container } = render(
      <BarrasVerticais dados={muitas.slice(0, 5)} series={series} estado="ativo" formatar={pessoas} rotuloDaLinha="Competência" vazio="-" />,
    );
    expect(within(container).queryByRole("button", { name: /Mostrar todas/ })).not.toBeInTheDocument();
    expect(within(container).queryAllByRole("img")).toHaveLength(0);
  });
});
