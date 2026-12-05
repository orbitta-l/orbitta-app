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
    // O pool padrão (forks) não inicia neste Windows: "Timeout starting forks runner".
    pool: "threads",
    setupFiles: "./vitest.setup.ts",
  },
});
