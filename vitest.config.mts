import { fileURLToPath } from "node:url";
import { defineTestConfig as nodeConfig } from "@forsakringskassan/vitest-config";
import { defineTestConfig as browserConfig } from "@forsakringskassan/vitest-config-jsdom";
import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        alias: {
            /* use sources directly, the package is only built by `npm run build` */
            "plugin-vue3": fileURLToPath(
                new URL("internal/plugin-vue3/src/index.ts", import.meta.url),
            ),
        },
    },
    test: {
        coverage: {
            enabled: true,
            exclude: ["**/index.ts"],
        },
        exclude: [
            "**/node_modules/**",
            "**/tests/**", // fixtures have their own test suites
        ],
        projects: [
            {
                extends: true,
                test: nodeConfig({
                    name: "node",
                    exclude: ["src/runtime/**/*.spec.ts"],
                    setupFiles: ["vitest.setup.mts"],
                    globalSetup: "vitest.global.mts",
                }),
            },
            {
                extends: true,
                test: browserConfig({
                    name: "browser",
                    include: ["src/runtime/**/**.spec.ts"],
                }),
            },
        ],
    },
});
