import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    // Neste Windows, forks e threads não iniciam ("Timeout starting ... runner");
    // vmThreads inicia.
    pool: "vmThreads",
    setupFiles: "./vitest.setup.ts",
  },
});
