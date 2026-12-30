import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Regras de qualidade do Vibe Coding Toolkit (rev 790a895), copiadas byte a byte.
import quality from "./eslint-rules/index.cjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["eslint-rules/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs,cjs}"],
    plugins: { quality },
    rules: {
      // warn: 1 arquivo legado acima do limite (ver docs/quality.md).
      "quality/max-lines": ["warn", { max: 350 }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "quality/no-direct-console": ["error", { logger: "@/lib/logger" }],
    },
  },
  {
    // Componentes nunca falam com o banco; páginas server, actions e lib podem.
    files: ["src/components/**/*.{ts,tsx}", "src/features/**/*.tsx"],
    rules: {
      "quality/no-direct-data-access": [
        "error",
        { modules: ["@/lib/prisma"], layers: ["src/"], bindings: ["prisma"] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "generated/**",
    "graphify-out/**",
    // Vendored agent skill content, not project code.
    ".agents/**",
    ".claude/**",
    ".superpowers/**",
  ]),
]);

export default eslintConfig;
