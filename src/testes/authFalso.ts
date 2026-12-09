// Sessão falsa compartilhada pelos testes de componentes que usam useAuth.
// No pool vmThreads, um módulo simulado por um arquivo de teste pode ser
// reaproveitado por outro; com o estado e as funções num único módulo, todos os
// arquivos falam com as mesmas funções e o teste não depende da ordem.

import { vi } from "vitest";

export const authFalso = {
  logout: vi.fn(),
  navigate: vi.fn(),
  estado: {
    profile: null as null | { nome?: string; email?: string; avatar_url?: string | null },
    pessoa: { id: "p1", nome: "Ana Lima", email: "ana@exemplo.com" } as { id: string; nome: string; email: string } | null,
    perfis: ["lider"] as string[],
    empresa: { id: "e1", nome: "Nebula Tech" } as { id: string; nome: string } | null,
  },
};

export function reiniciarAuthFalso(estado: Partial<typeof authFalso.estado> = {}) {
  authFalso.logout.mockClear();
  authFalso.navigate.mockClear();
  authFalso.estado = {
    profile: null,
    pessoa: { id: "p1", nome: "Ana Lima", email: "ana@exemplo.com" },
    perfis: ["lider"],
    empresa: { id: "e1", nome: "Nebula Tech" },
    ...estado,
  };
}

export function useAuthFalso() {
  return { logout: authFalso.logout, ...authFalso.estado };
}
