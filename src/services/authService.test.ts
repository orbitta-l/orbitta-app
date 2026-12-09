import { describe, it, expect, vi, beforeEach } from "vitest";

const signOut = vi.fn();

vi.mock("@/lib/supabaseClient", () => ({
  supabase: { auth: { signOut: (...args: unknown[]) => signOut(...args) } },
}));

import { logoutUser } from "./authService";

describe("logoutUser", () => {
  beforeEach(() => signOut.mockReset());

  it("sai no servidor quando a rede responde", async () => {
    signOut.mockResolvedValue({ error: null });
    await logoutUser();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("se o servidor recusa, apaga a sessão do navegador mesmo assim", async () => {
    signOut.mockResolvedValueOnce({ error: { message: "Failed to fetch" } }).mockResolvedValueOnce({ error: null });
    await logoutUser();
    expect(signOut).toHaveBeenLastCalledWith({ scope: "local" });
  });

  it("se a chamada lança erro, também apaga a sessão do navegador", async () => {
    signOut.mockRejectedValueOnce(new Error("rede fora")).mockResolvedValueOnce({ error: null });
    await expect(logoutUser()).resolves.toBeUndefined();
    expect(signOut).toHaveBeenLastCalledWith({ scope: "local" });
  });
});
