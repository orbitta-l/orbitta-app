// Sessão falsa compartilhada pelos testes de componentes que usam useAuth.
// No pool vmThreads, um módulo simulado por um arquivo de teste pode ser
// reaproveitado por outro; com o estado e as funções num único módulo, todos os
// arquivos falam com as mesmas funções e o teste não depende da ordem.

import { vi } from "vitest";

export const authFalso = {
  login: vi.fn(),
  logout: vi.fn(),
  navigate: vi.fn(),
  recarregarSessao: vi.fn(),
  estado: {
    pessoa: { id: "p1", nome: "Ana Lima", email: "ana@exemplo.com" } as { id: string; nome: string; email: string } | null,
    perfis: ["lider"] as string[],
    empresa: { id: "e1", nome: "Nebula Tech" } as { id: string; nome: string } | null,
    isAuthenticated: true,
    loading: false,
    erroSessao: false,
    destinoInicial: "/lider" as string | null,
  },
};

export function reiniciarAuthFalso(estado: Partial<typeof authFalso.estado> = {}) {
  authFalso.login.mockReset();
  authFalso.logout.mockClear();
  authFalso.navigate.mockClear();
  authFalso.recarregarSessao.mockClear();
  authFalso.estado = {
    pessoa: { id: "p1", nome: "Ana Lima", email: "ana@exemplo.com" },
    perfis: ["lider"],
    empresa: { id: "e1", nome: "Nebula Tech" },
    isAuthenticated: true,
    loading: false,
    erroSessao: false,
    destinoInicial: "/lider",
    ...estado,
  };
}

export function useAuthFalso() {
  return { login: authFalso.login, logout: authFalso.logout, recarregarSessao: authFalso.recarregarSessao, ...authFalso.estado };
}
