import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Links come from `@/components/ui/app-link`: `next/link` with prefetching off by default.
const LINK_RULE = {
  name: "next/link",
  message:
    "Import Link from @/components/ui/app-link (prefetch is off by default; pass prefetch where it helps).",
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Server-only modules must not be reachable from client-capable code.
    files: [
      "src/components/**/*.{ts,tsx}",
      "src/hooks/**/*.{ts,tsx}",
      "src/providers/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [LINK_RULE],
          patterns: [
            {
              group: ["@/env", "@/lib/erpnext/*", "@/lib/security/actor"],
              message:
                "Server-only module: import it from a route handler or server component, not client-capable code.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { paths: [LINK_RULE] }] },
  },
  {
    files: ["src/components/ui/app-link.tsx", "**/*.test.{ts,tsx}"],
    rules: { "no-restricted-imports": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
