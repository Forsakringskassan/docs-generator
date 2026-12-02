import {
    frontMatterFileReader,
    navigationFileReader,
    vueFileReader,
} from "./dist/index.mjs";

/**
 * @param {{description: string, value: string, type?: string, mixName?: string }} entry
 * @param {Set<string>} colorReferences
 * @returns {string}
 */
function renderVariable(entry, colorReferences) {
    const reference = /^var\((--[\w-]+)\)$/.exec(entry.value)?.[1];
    const label = entry.mixName ?? reference ?? entry.value;
    if (
        entry.type === "color" &&
        entry.value !== "inherit" &&
        entry.value !== "initial" &&
        (!reference || colorReferences.has(reference))
    ) {
        const color = entry.value.replaceAll("--docs-", "--preview-");
        return `<code class="preview-color" style="--current-value: ${color}">${label}</code>`;
    }
    return `\`${label}\``;
}

/**
 * @param {string} value
 * @returns {string}
 */
function capitalize(value) {
    return `${value[0].toUpperCase()}${value.slice(1)}`;
}

async function cssVariablesFileReader(filePath) {
    const { default: module } = await import(`./${filePath}`);
    // Give swatches their own base-theme variables so CSS resolves references and fallbacks.
    const colorDefaults = Object.entries(module).flatMap(([group, entry]) => {
        const prefix = group === "*" ? "--docs-" : `--docs-${group}-`;
        return Object.entries(entry.variables)
            .filter(([, it]) => it.type === "color")
            .map(([name, it]) => [`${prefix}${name}`, it.value]);
    });
    const colorReferences = new Set(colorDefaults.map(([name]) => name));
    const swatchStyle = colorDefaults
        .map(([name, value]) => `${name}: ${value}`)
        .join("; ")
        .replaceAll("--docs-", "--preview-");
    const groups = Object.entries(module).map(([key, entry]) => {
        const name = key === "*" ? "Global" : capitalize(key);
        const prefix = key === "*" ? "--docs-" : `--docs-${key}-`;
        const heading = `## ${name}`;
        const description = entry.description;
        const table = [
            `| Variable | Default value | Description |`,
            `|----------|---------------|-------------|`,
            ...Object.entries(entry.variables)
                .filter(([, it]) => it.documented !== false)
                .map(([variable, it]) => {
                    const prefixedName = `${prefix}${variable}`;
                    return `| \`${prefixedName}\` | ${renderVariable(
                        it,
                        colorReferences,
                    )} | ${it.description ?? "-"} |`;
                }),
        ].join("\n");
        return [heading, description, table].join("\n\n");
    });
    const mixGuide = [
        "::: details Color mixes",
        ...Object.values(module)
            .flatMap((group) => Object.values(group.variables))
            .filter((entry) => entry.mixName)
            .map((entry) => `${entry.mixName}\n: \`${entry.value}\``),
        ":::",
    ].join("\n\n");
    const doc = {
        kind: "partial",
        id: `fs:${filePath.replaceAll("\\", "/")}`,
        name: `css-variables:${filePath.replaceAll("\\", "/")}`,
        alias: [],
        body: [
            mixGuide,
            `<div class="theme-variables" style="${swatchStyle}">`,
            ...groups,
            "</div>",
        ].join("\n\n"),
        format: "markdown",
        tags: [],
        fileInfo: {
            fullPath: null,
        },
    };
    return [doc];
}

export default {
    sourceFiles: [
        {
            include: "docs/**/*.md",
            exclude: ["docs/node_modules/**", "docs/examples/**"],
            basePath: "./docs/",
            fileReader: frontMatterFileReader,
        },
        {
            include: "docs/*/**/*.json",
            exclude: [
                "docs/src/**",
                "docs/node_modules/**",
                "docs/examples/**",
            ],
            basePath: "./docs/",
            fileReader: navigationFileReader,
        },
        {
            include: "README.md",
            basePath: "./",
            fileReader: frontMatterFileReader,
            transform(doc) {
                doc.name = "FK Documentation generator";
                doc.attributes.title = "FK Documentation generator";
                doc.body = doc.body.replace(/^# .*$/m, "");
                return doc;
            },
        },
        {
            include: [
                "node_modules/@forsakringskassan/docs-live-example/README.md",
            ],
            basePath: "./node_modules/@forsakringskassan/docs-live-example",
            fileReader: frontMatterFileReader,
            transform(doc) {
                doc.template = "content-with-menu";
                doc.name = "Live example";
                doc.attributes.title = "Live example";
                doc.attributes.sortorder = 1;
                doc.fileInfo.path = "./live-example";
                doc.body = doc.body.replace(/^# .*$/m, "");
                return doc;
            },
        },
        {
            include: "CHANGELOG.md",
            basePath: "./",
            fileReader: frontMatterFileReader,
            transform(doc) {
                doc.name = "changelog";
                doc.attributes.title = "Changelog";
                doc.body = doc.body
                    .replace(/^# CHANGELOG$/m, "")
                    .replaceAll("{@", "{@@");
                return doc;
            },
        },
        {
            include: "src/style/css-variables.mjs",
            basePath: "./src/style",
            fileReader: cssVariablesFileReader,
        },
        {
            include: "docs/markdown/api/vue/*.vue",
            fileReader: vueFileReader,
        },
    ],
};
