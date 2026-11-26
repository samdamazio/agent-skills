import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Segue a doc do Next (guides/testing/vitest). O alias `@/` vem do
// tsconfig pela resolução nativa do Vite 8, no lugar do vite-tsconfig-paths.
export default defineConfig({
  plugins: [react()],
  // Se usar `server-only`, ele lança fora do build do Next (condição
  // `react-server`); nos testes, aponte para o módulo vazio:
  // alias: { "server-only": resolve("node_modules/server-only/empty.js") },
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // E2E (Playwright) mora em e2e/ e não roda aqui.
    exclude: ["e2e/**", "node_modules/**"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/app/**/layout.tsx"],
      reporter: ["text-summary", "lcov", "json-summary"],
      // Piso, não meta: impede que código novo entre sem teste. Suba os
      // números quando a cobertura real subir; nunca os abaixe para passar.
      thresholds: {
        statements: 80,
        branches: 55,
        functions: 75,
        lines: 80,
      },
    },
  },
});
