import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom";
import "@testing-library/jest-dom/vitest"; // Adiciona a referência de tipo para Vitest

// No pool vmThreads a limpeza automática da Testing Library não roda: limpa a
// tela entre um teste e outro para os renders não se acumularem.
afterEach(() => cleanup());

