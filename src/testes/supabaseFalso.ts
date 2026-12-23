// Cliente do Supabase falso, num módulo único pelo mesmo motivo de authFalso.ts:
// os arquivos de teste que dividem um worker falam com as mesmas funções.

import { vi } from "vitest";

export const supabaseFalso = {
  signOut: vi.fn(),
  rpc: vi.fn(),
};

export const supabase = { auth: { signOut: supabaseFalso.signOut }, rpc: supabaseFalso.rpc };
