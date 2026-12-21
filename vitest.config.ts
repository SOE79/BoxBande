import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
const path = (s: string) => fileURLToPath(new URL(s, import.meta.url));
export default defineConfig({
  resolve: {
    alias: { "@vercel/blob": path("./tests/blob.ts"), "@": path("./") },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
