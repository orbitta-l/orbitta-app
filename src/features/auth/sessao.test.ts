import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: {} }));

import { rotaInicial, type SessaoNova } from "./sessao";
import type { Usuario } from "@/types/mer";

function sessao(perfis: SessaoNova["perfis"], primeiroAcesso = false): SessaoNova {
  return {
    pessoa: { id: "p1", nome: "Ana", email: "ana@x.test", vinculo: null, cargo_id: null, primeiro_acesso: primeiroAcesso },
    perfis,
    empresa: { id: "e1", nome: "Empresa" },
  };
}

describe("rotaInicial", () => {
  it("leva cada perfil do esquema novo à sua tela", () => {
    expect(rotaInicial(sessao(["rh"]), null)).toBe("/rh");
    expect(rotaInicial(sessao(["lider"]), null)).toBe("/lider");
    expect(rotaInicial(sessao(["liderado"]), null)).toBe("/liderado");
  });

  it("dá prioridade ao RH e depois ao líder quando a pessoa tem vários perfis", () => {
    expect(rotaInicial(sessao(["liderado", "lider"]), null)).toBe("/lider");
    expect(rotaInicial(sessao(["lider", "rh"]), null)).toBe("/rh");
  });

  it("manda para a troca de senha no primeiro acesso, para qualquer perfil", () => {
    expect(rotaInicial(sessao(["lider"], true), null)).toBe("/set-new-password");
    expect(rotaInicial(sessao(["rh"], true), null)).toBe("/set-new-password");
  });

  it("mantém as telas antigas para quem só existe no esquema antigo", () => {
    const lider = { role: "LIDER", first_login: false } as Usuario;
    const lideradoNovo = { role: "LIDERADO", first_login: true } as Usuario;
    expect(rotaInicial(null, lider)).toBe("/dashboard-lider");
    expect(rotaInicial(null, lideradoNovo)).toBe("/set-new-password");
  });

  it("sem cadastro em nenhum esquema não tem rota", () => {
    expect(rotaInicial(null, null)).toBeNull();
    expect(rotaInicial(sessao([]), null)).toBeNull();
  });
});
