import { useTheme } from "next-themes";

/** true quando o tema em uso (escolhido ou do sistema) é o escuro. */
export function useTemaEscuro(): boolean {
  return useTheme().resolvedTheme === "dark";
}
