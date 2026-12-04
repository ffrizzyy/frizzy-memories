import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    // Remote dev-branch queries occasionally hit a cold start; unit tests are
    // still sub-second, so this only affects genuinely stuck tests.
    testTimeout: 30_000,
    coverage: {
      include: ["lib/**"],
    },
  },
});
