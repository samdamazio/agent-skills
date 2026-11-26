import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import tseslint from "typescript-eslint";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Regras com informação de tipo: pegam promises soltas, `any` vazando,
  // condições sempre verdadeiras e switch não exaustivo.
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      // Template literals com números são comuns em classes e textos.
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
    },
  },
  // Fixtures do Playwright usam `use()`, que não é o hook do React.
  {
    files: ["e2e/**"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  // Opcional: se houver uma camada de domínio pura, barre imports de fora.
  {
    files: ["src/domain/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/server",
                "@/server/**",
                "@/db",
                "@/db/**",
                "@/app",
                "@/app/**",
                "@/components",
                "@/components/**",
                "@/hooks",
                "@/hooks/**",
                "react",
                "react/**",
                "react-dom",
                "react-dom/**",
                "next",
                "next/**",
                "server-only",
                "node:*",
              ],
              message: "O domínio é puro: sem I/O, React ou Next.",
            },
            {
              // Caminhos relativos que escapam do domínio para camadas de fora.
              regex: "^(\\.\\./)+(server|db|app|components|hooks)(/|$)",
              message: "O domínio é puro: sem I/O, React ou Next.",
            },
          ],
        },
      ],
    },
  },
  // Desliga regras de estilo que conflitam com o Prettier (deve vir por último).
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    // Skills de agentes instaladas via `npx skills` (conteúdo de terceiros).
    ".claude/skills/**",
    ".agents/**",
  ]),
]);

export default eslintConfig;
