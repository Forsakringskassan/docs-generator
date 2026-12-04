import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import nativePath from "node:path";
import path from "node:path/posix";
import { URL, fileURLToPath } from "node:url";
import { Extractor, ExtractorConfig } from "@microsoft/api-extractor";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import { workerPlugin } from "@sidvind/rollup-plugin-worker";
import esbuild from "esbuild";
import isCI from "is-ci";
import { defineConfig, rollup } from "rollup";
import esbuildPlugin from "rollup-plugin-esbuild";
import { visualizer } from "rollup-plugin-visualizer";
import * as sass from "sass";
import cssVariables from "./src/style/css-variables.mjs";
import { syntaxHighlighting } from "./src/style/syntax-highlighting.mjs";

const { externalDependencies, peerDependencies } = JSON.parse(
    await fs.readFile("package.json", "utf8"),
);

const rootDir = import.meta.dirname;
const syntaxHighlightingUrl = new URL("docs:syntax-highlighting");

/** @type {import("sass").Importer<"async">} */
const sassCSSVariableImporter = {
    canonicalize(url, context) {
        if (url === "syntax-highlighting") {
            return syntaxHighlightingUrl;
        }
        const canonicalUrl = new URL(`${url}.mjs`, context.containingUrl);
        const filePath = fileURLToPath(canonicalUrl);
        if (existsSync(filePath)) {
            return canonicalUrl;
        }
        return null;
    },
    async load(canonicalUrl) {
        if (canonicalUrl.href === syntaxHighlightingUrl.href) {
            return { contents: syntaxHighlighting, syntax: "css" };
        }
        const { default: module } = await import(canonicalUrl);
        const variables = Object.entries(module).flatMap(([key, entry]) => {
            const prefix = key === "*" ? "--docs-" : `--docs-${key}-`;
            return Object.entries(entry.variables).map(([variable, it]) => {
                return {
                    variable: `${prefix}${variable}`,
                    value: it.fallback ?? it.value,
                };
            });
        });
        const lines = variables.map((it) => `${it.variable}: ${it.value};`);
        return {
            contents: `:root { ${lines.join(" ")} }`,
            syntax: "css",
        };
    },
};

function bundledFontStyles(name, css, variable, value) {
    // Keep these comments through Sass imports so the generator can omit either font.
    return `/*! docs-generator-font:${name}:start */
${css}
:root { ${variable}: ${value}; }
/*! docs-generator-font:${name}:end */`;
}

async function buildFonts() {
    const inter = new URL(import.meta.resolve("@fontsource-variable/inter"));
    const codeFont = new URL(
        import.meta.resolve("@fontsource-variable/jetbrains-mono"),
    );
    const preamble =
        "// This file is generated from Fontsource, changes will be overwritten.\n// stylelint-disable";
    const dst = "src/style/_fonts.scss";
    const codeFontFolder = "jetbrains-mono";
    const codeFontOutput = path.join("dist/style", codeFontFolder);

    console.log();
    console.log("Generating", dst);

    const [interCss, codeNormal, codeItalic] = await Promise.all([
        fs.readFile(inter, "utf8"),
        fs.readFile(codeFont, "utf8"),
        fs.readFile(new URL("wght-italic.css", codeFont), "utf8"),
    ]);
    const codeCss = [codeNormal, codeItalic]
        .join("\n\n")
        .replaceAll("url(./files/", () => `url(./${codeFontFolder}/files/`);
    const content = [
        preamble,
        bundledFontStyles(
            "inter",
            interCss.replaceAll("files/", ""),
            "--docs-font-family",
            cssVariables["*"].variables["font-family"].value,
        ),
        bundledFontStyles(
            "jetbrains-mono",
            codeCss,
            "--docs-code-font-family",
            cssVariables.code.variables["font-family"].value,
        ),
    ].join("\n\n");

    await fs.mkdir(codeFontOutput, { recursive: true });
    await Promise.all([
        fs.cp(new URL("files/", codeFont), path.join(codeFontOutput, "files"), {
            recursive: true,
        }),
        fs.copyFile(
            new URL("LICENSE", codeFont),
            path.join(codeFontOutput, "LICENSE"),
        ),
        fs.writeFile(dst, content, "utf8"),
    ]);
}

/**
 * @param {Array<{ src: string, dst: string }>} entrypoints
 */
async function buildStyle(entrypoints) {
    console.log();
    for (const { src, dst } of entrypoints) {
        console.log("Building", src, "->", dst);
        const result = await sass.compileAsync(src, {
            style: "expanded",
            loadPaths: ["./node_modules"],
            importers: [sassCSSVariableImporter],
        });
        await fs.mkdir(path.dirname(dst), { recursive: true });
        await fs.writeFile(dst, result.css, "utf8");
    }
}

async function getProcessorScripts() {
    const { availableProcessors, processorRuntimeName } =
        await import("./dist/index.mjs");
    return availableProcessors
        .filter((processor) => {
            return processor.runtime && processor.runtime.length > 0;
        })
        .flatMap((processor) => {
            return processor.runtime.map((entry) => ({
                in: entry.src,
                out: processorRuntimeName(processor, entry),
            }));
        });
}

async function build() {
    await fs.rm("dist", { recursive: true, force: true });

    const packageJson = fileURLToPath(import.meta.resolve("./package.json"));
    const options = defineConfig({
        input: ["src/index.ts", "src/markdown.ts"],
        external: [
            "@babel/core",
            "express",
            "vue",
            "vue/compiler-sfc",
            "vue-template-compiler",
            "@vue/compiler-core",
            "@vue/compiler-sfc",
            "@vue/component-compiler",
            "@vue/component-compiler-utils",
            "typescript",
            packageJson,
            ...externalDependencies,
            ...Object.keys(peerDependencies),
        ],
        plugins: [
            commonjs(),
            nodeResolve({
                preferBuiltins: true,
            }),
            json(),
            workerPlugin(),
            esbuildPlugin({
                platform: "node",
                format: "esm",
                target: ["node22"],
            }),
            visualizer({
                filename: "temp/bundle.html",
            }),
        ],
    });
    const bundle = await rollup(options);
    const { output } = await bundle.write({
        dir: "dist",
        format: "esm",
        sourcemap: true,
        entryFileNames: "[name].mjs",
        chunkFileNames: "[name]-[hash].mjs",
        importAttributesKey: "with",
        banner: [
            `import { createRequire as $createRequire } from "node:module";`,
            ``,
            `const require = $createRequire(import.meta.url);`,
            ``,
        ].join("\n"),
        manualChunks(id) {
            const fullPath = id.replace(/\?.*/, "").replace("\u{0}", "");
            const base = nativePath
                .relative(rootDir, fullPath)
                .replaceAll("\\", "/");
            if (base.startsWith("node_modules/")) {
                return "vendor";
            }
            if (base.startsWith("internal/plugin-vue2")) {
                return "vue2";
            }
            if (base.startsWith("internal/plugin-vue3")) {
                return "vue3";
            }
            return undefined;
        },
    });
    for (const item of output) {
        if (item.type === "chunk") {
            console.log(path.join("dist", item.fileName), "written");
        }
    }
    await bundle.close();

    const processorScripts = await getProcessorScripts();
    const result = await esbuild.build({
        entryPoints: [
            { in: "src/runtime/bootstrap.ts", out: "runtime-bootstrap" },
            { in: "src/runtime/index.ts", out: "runtime-internal" },
            { in: "src/runtime/stub.ts", out: "runtime" },
            ...processorScripts,
        ],
        bundle: true,
        metafile: true,
        format: "esm",
        platform: "browser",
        outExtension: {
            ".js": ".mjs",
        },
        logLevel: "info",
        outdir: "dist",
    });
    console.log(await esbuild.analyzeMetafile(result.metafile));

    if (isCI) {
        console.group(`Running API Extractor in CI mode.`);
    } else {
        console.group(`Running API Extractor in local mode.`);
    }
    for (const entrypoint of ["index", "markdown", "runtime", "fixtures"]) {
        const filename = `config/api-extractor-${entrypoint}.json`;
        const config = ExtractorConfig.loadFileAndPrepare(filename);
        const result = Extractor.invoke(config, {
            localBuild: !isCI,
            showVerboseMessages: true,
        });
        if (result.succeeded) {
            console.log(`API Extractor completed successfully`);
        } else {
            const { errorCount, warningCount } = result;
            console.error(
                [
                    "API Extractor completed with",
                    `${errorCount} error(s) and ${warningCount} warning(s)`,
                ].join("\n"),
            );
            process.exitCode = 1;
        }
    }
    console.groupEnd();

    const fixtureDir = "src/processors/api-extractor/__fixtures__";
    await fs.cp(
        path.join(fixtureDir, "model.api.json"),
        path.join(fixtureDir, "duplicate.api.json"),
    );

    await buildFonts();
    await buildStyle([
        { src: "src/style/core.scss", dst: "dist/style/core.css" },
        { src: "src/style/site.scss", dst: "dist/style/site.css" },
        { src: "src/style/style.scss", dst: "dist/style/index.css" },
        { src: "src/style/theme/fkui.scss", dst: "dist/style/theme/fkui.css" },
    ]);
}

try {
    await build();
} catch (err) {
    console.error(err);
    process.exitCode = 1;
}
