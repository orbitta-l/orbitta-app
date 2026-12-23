import { describe, it, expect, beforeEach } from "vitest";

import { supabaseFalso } from "@/testes/supabaseFalso";
import { logoutUser } from "./authService";

const { signOut } = supabaseFalso;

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
