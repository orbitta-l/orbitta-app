import { beforeEach, describe, expect, it } from "vitest";

import { carregarSessaoNova, rotaInicial, type SessaoNova } from "./sessao";
import { supabaseFalso } from "@/testes/supabaseFalso";

const { rpc } = supabaseFalso;

function sessao(perfis: SessaoNova["perfis"], primeiroAcesso = false): SessaoNova {
  return {
    pessoa: { id: "p1", nome: "Ana", email: "ana@x.test", vinculo: null, cargo_id: null, primeiro_acesso: primeiroAcesso },
    perfis,
    empresa: { id: "e1", nome: "Empresa" },
  };
}

describe("rotaInicial", () => {
  it("leva cada perfil à sua tela", () => {
    expect(rotaInicial(sessao(["rh"]))).toBe("/rh");
    expect(rotaInicial(sessao(["lider"]))).toBe("/lider");
    expect(rotaInicial(sessao(["liderado"]))).toBe("/liderado");
  });

  it("dá prioridade ao RH e depois ao líder quando a pessoa tem vários perfis", () => {
    expect(rotaInicial(sessao(["liderado", "lider"]))).toBe("/lider");
    expect(rotaInicial(sessao(["lider", "rh"]))).toBe("/rh");
  });

  it("manda para a troca de senha no primeiro acesso, para qualquer perfil", () => {
    expect(rotaInicial(sessao(["lider"], true))).toBe("/set-new-password");
    expect(rotaInicial(sessao(["rh"], true))).toBe("/set-new-password");
  });

  it("sem cadastro ou sem área própria, leva ao aviso de conta sem cadastro", () => {
    expect(rotaInicial(null)).toBe("/sem-cadastro");
    expect(rotaInicial(sessao([]))).toBe("/sem-cadastro");
  });
});

describe("carregarSessaoNova", () => {
  beforeEach(() => rpc.mockReset());

  it("devolve null quando a conta não tem cadastro", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    await expect(carregarSessaoNova()).resolves.toBeNull();
  });

  it("falha de rede ou do banco vira erro, não falta de cadastro", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "fora do ar" } });
    await expect(carregarSessaoNova()).rejects.toThrow();
  });
});
