import { defineConfig } from "vitest/config";

// @ts-ignore
export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 120000,
    hookTimeout: 120000,
    coverage: {
      provider: "v8",
      enabled: true, // Optional: ensures coverage runs
      //@ts-ignore
      all: true, // This is the key setting
      include: ["src/**/*.ts"], // Tells Vitest where your source code lives
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "coverage",
      exclude: [
        "node_modules/",
        "dist/",
        "tests/",
        "**/*.d.ts",
        "src/types/" // Example of excluding specific src subfolders
      ]
    }
  }
});