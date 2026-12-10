import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Tests live beside the code they cover, never in a mirrored tree.
    include: ["src/**/*.test.ts"],
    environment: "node",
    // An address nothing answers at. The client is made as its module loads, so
    // it has to be given one, and given the real one a test that forgot to
    // stand something in for the database would write to it.
    env: { DATABASE_URL: "postgresql://nobody@localhost:1/none" },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
