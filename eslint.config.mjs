import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Pre-Next.js source files kept only as reference for the public-site spec.
    "spec/**",
  ]),
  {
    // React Bits sources are vendored verbatim (bar data/prop adaptation) and
    // measure refs synchronously during render for their WebGL layout. Keep
    // them close to upstream instead of rewriting their render model.
    files: [
      "components/landing/hyperspeed.tsx",
      "components/landing/reflective-card.tsx",
      "components/landing/warp-text.tsx",
      "components/landing/circular-carousel.tsx",
      "components/landing/card-swap.tsx",
      "components/people/light-tunnel.tsx",
    ],
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "prefer-const": "off",
    },
  },
]);

export default eslintConfig;
