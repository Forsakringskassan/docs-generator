import fs from "node:fs/promises";
import path from "node:path";
import { type Plugin, type PluginBuild } from "esbuild";
import { babelParse, parse as parseSFC } from "vue/compiler-sfc";

const pluginName = "type-dependencies";

type Statement = ReturnType<typeof babelParse>["program"]["body"][number];

/**
 * Returns the module specifier if the statement is an import or re-export
 * consisting only of types (and thus erased by esbuild before it is
 * resolved), `null` otherwise.
 */
function getTypeOnlySource(node: Statement): string | null {
    switch (node.type) {
        case "ImportDeclaration": {
            if (node.importKind === "type") {
                return node.source.value;
            }
            const { specifiers } = node;
            const allTypes =
                specifiers.length > 0 &&
                specifiers.every(
                    (it) =>
                        it.type === "ImportSpecifier" &&
                        it.importKind === "type",
                );
            return allTypes ? node.source.value : null;
        }
        case "ExportNamedDeclaration": {
            if (!node.source) {
                return null;
            }
            if (node.exportKind === "type") {
                return node.source.value;
            }
            const { specifiers } = node;
            const allTypes =
                specifiers.length > 0 &&
                specifiers.every(
                    (it) =>
                        it.type === "ExportSpecifier" &&
                        it.exportKind === "type",
                );
            return allTypes ? node.source.value : null;
        }
        case "ExportAllDeclaration":
            return node.exportKind === "type" ? node.source.value : null;
        default:
            return null;
    }
}

function findTypeOnlyImports(code: string): string[] {
    const ast = babelParse(code, {
        sourceType: "module",
        plugins: ["typescript"],
        errorRecovery: true,
    });
    return ast.program.body
        .map(getTypeOnlySource)
        .filter((it): it is string => it !== null);
}

function isVueFile(filePath: string): boolean {
    return filePath.endsWith(".vue");
}

function isScriptFile(filePath: string): boolean {
    return /\.[cm]?[jt]sx?$/.test(filePath);
}

async function readScripts(filePath: string): Promise<string[]> {
    const content = await fs.readFile(filePath, "utf8");
    if (!isVueFile(filePath)) {
        return [content];
    }
    const { descriptor } = parseSFC(content, { filename: filePath });
    return [descriptor.script, descriptor.scriptSetup]
        .filter((it) => it !== null)
        .map((it) => it.content);
}

/**
 * Esbuild plugin collecting files referenced only by type-only imports and
 * exports, such as `import type` and `export type`.
 *
 * Esbuild erases such imports before resolving them so they never show up in
 * the metafile. This plugin scans each loaded file (including the `.vue`
 * `<script>` blocks and the virtual entrypoint), resolves type-only imports
 * using esbuild and recursively scans the resolved files.
 *
 * Files in `node_modules` and external modules are ignored.
 *
 * The plugin never loads any files itself and must be placed before other
 * plugins with `onLoad` callbacks (e.g. Vue and virtual entry plugin).
 *
 * @internal
 * @param found - Absolute paths to all found files are added to this set.
 * @param virtualEntries - Optional virtual entries (from `virtualEntryPlugin`) to scan.
 */
export function typeDependenciesPlugin(
    found: Set<string>,
    virtualEntries: Record<string, string> = {},
): Plugin {
    const visited = new Map<string, Promise<void>>();

    async function scan(
        build: PluginBuild,
        code: string,
        resolveDir: string,
    ): Promise<void> {
        const sources = findTypeOnlyImports(code);
        const resolving = sources.map(async (source) => {
            const result = await build.resolve(source, {
                kind: "import-statement",
                resolveDir,
            });
            if (result.errors.length > 0 || result.external) {
                return;
            }
            const resolved = result.path;
            if (
                result.namespace !== "file" ||
                resolved.split(path.sep).includes("node_modules")
            ) {
                return;
            }
            found.add(resolved);
            await visit(build, resolved);
        });
        await Promise.all(resolving);
    }

    function visit(build: PluginBuild, filePath: string): Promise<void> {
        const existing = visited.get(filePath);
        if (existing) {
            return existing;
        }
        const promise = (async () => {
            if (!isScriptFile(filePath) && !isVueFile(filePath)) {
                return;
            }
            const scripts = await readScripts(filePath);
            const resolveDir = path.dirname(filePath);
            await Promise.all(
                scripts.map((code) => scan(build, code, resolveDir)),
            );
        })();
        visited.set(filePath, promise);
        return promise;
    }

    return {
        name: pluginName,
        setup(build) {
            build.onLoad(
                { filter: /\.(?:[cm]?[jt]sx?|vue)$/, namespace: "file" },
                async (args) => {
                    if (!args.path.split(path.sep).includes("node_modules")) {
                        await visit(build, args.path);
                    }
                    return undefined;
                },
            );
            build.onLoad(
                { filter: /.*/, namespace: "virtual-entry" },
                async (args) => {
                    if (Object.hasOwn(virtualEntries, args.path)) {
                        const code = virtualEntries[args.path];
                        /* args.path is "virtual:${sourceFile}:${outputFile}" */
                        const [, sourceFile] = args.path.split(":", 2);
                        await scan(build, code, path.dirname(sourceFile));
                    }
                    return undefined;
                },
            );
        },
    };
}
