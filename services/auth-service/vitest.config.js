import { defineConfig } from "vitest/config";
export default defineConfig({
    test: {
        environment: "node",
        globals: true,
        include: ["tests/**/*.test.ts"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html", "lcov"],
            reportsDirectory: "coverage",
            exclude: [
                "node_modules/",
                "dist/",
                "tests/",
                "**/*.d.ts"
            ]
        }
    }
});
//# sourceMappingURL=vitest.config.js.map