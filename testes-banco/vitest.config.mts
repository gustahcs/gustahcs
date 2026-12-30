import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const raiz = new URL("..", import.meta.url).pathname;

export default defineConfig({
  root: raiz,
  test: {
    include: ["testes-banco/**/*.test.ts"],
    env: loadEnv("", raiz, "NEXT_PUBLIC_"),
    testTimeout: 15000,
    hookTimeout: 30000,
  },
});
