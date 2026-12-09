import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TrocarFotoDialog } from "./TrocarFotoDialog";

const enviarFoto = vi.fn();
const removerFoto = vi.fn();
vi.mock("../api", () => ({
  enviarFoto: (...a: unknown[]) => enviarFoto(...a),
  removerFoto: (...a: unknown[]) => removerFoto(...a),
  urlsDasFotos: vi.fn().mockResolvedValue({}),
  caminhoDaMinhaFoto: vi.fn().mockResolvedValue(null),
}));
const reduzida = new Blob(["webp"], { type: "image/webp" });
vi.mock("../imagem", () => ({ reduzirParaWebp: vi.fn(async () => reduzida) }));
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

function montar(fotoAtual: string | null = null, aoFechar = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TrocarFotoDialog aberto aoFechar={aoFechar} nome="Joana Souza" fotoAtual={fotoAtual} />
    </QueryClientProvider>,
  );
  return aoFechar;
}

const escolher = (arquivo: File) => fireEvent.change(screen.getByLabelText("Escolher imagem"), { target: { files: [arquivo] } });

describe("TrocarFotoDialog", () => {
  beforeEach(() => {
    enviarFoto.mockReset().mockResolvedValue(undefined);
    removerFoto.mockReset().mockResolvedValue(undefined);
    URL.createObjectURL = vi.fn(() => "blob:previa");
    URL.revokeObjectURL = vi.fn();
  });

  it("arquivo de outro tipo mostra o erro e não deixa salvar", () => {
    montar();
    escolher(new File(["x"], "foto.gif", { type: "image/gif" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Use uma imagem JPG, PNG ou WebP.");
    expect(screen.getByRole("button", { name: "Salvar foto" })).toBeDisabled();
  });

  it("salvar reduz a imagem, envia e fecha", async () => {
    const aoFechar = montar();
    escolher(new File(["x"], "foto.png", { type: "image/png" }));
    expect(screen.getByRole("img", { name: "Prévia da foto de Joana Souza" })).toHaveAttribute("src", "blob:previa");
    fireEvent.click(screen.getByRole("button", { name: "Salvar foto" }));
    await waitFor(() => expect(enviarFoto).toHaveBeenCalledWith(reduzida));
    await waitFor(() => expect(aoFechar).toHaveBeenCalled());
  });

  it("erro ao enviar mostra a mensagem e mantém o diálogo aberto", async () => {
    enviarFoto.mockRejectedValueOnce(new Error("Não foi possível enviar a foto. Tente de novo."));
    const aoFechar = montar();
    escolher(new File(["x"], "foto.jpg", { type: "image/jpeg" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar foto" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível enviar a foto. Tente de novo.");
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("com foto, Remover foto chama a remoção", async () => {
    const aoFechar = montar("https://exemplo.invalid/foto.webp");
    fireEvent.click(screen.getByRole("button", { name: "Remover foto" }));
    await waitFor(() => expect(removerFoto).toHaveBeenCalled());
    await waitFor(() => expect(aoFechar).toHaveBeenCalled());
  });

  it("sem foto, não oferece remover", () => {
    montar();
    expect(screen.queryByRole("button", { name: "Remover foto" })).not.toBeInTheDocument();
  });
});
