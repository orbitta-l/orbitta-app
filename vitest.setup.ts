import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom";
import "@testing-library/jest-dom/vitest"; // Adiciona a referência de tipo para Vitest

// No pool vmThreads a limpeza automática da Testing Library não roda: limpa a
// tela entre um teste e outro para os renders não se acumularem.
afterEach(() => cleanup());

// Nenhum teste fala com o Supabase de verdade. Fica aqui, e não em cada arquivo,
// porque no vmThreads um arquivo que carregasse o cliente real o deixaria em cache
// para os seguintes.
vi.mock("@/lib/supabaseClient", async () => ({ supabase: (await import("@/testes/supabaseFalso")).supabase }));
