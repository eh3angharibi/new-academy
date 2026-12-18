import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "lucide-react", message: "Import icons from @/components/ui/icons." }],
        },
      ],
    },
  },
  {
    files: ["components/ui/icons.tsx"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    // This standalone CommonJS helper resolves an optional, externally installed docx module.
    files: ["scripts/guide/build-docx.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "generated/**",
    "playwright-report/**",
    "test-results/**",
    "storage/**",
  ]),
]);

export default eslintConfig;
