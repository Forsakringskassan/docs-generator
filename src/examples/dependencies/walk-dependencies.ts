import fs from "node:fs/promises";
import path from "node:path";
import { parse as parseSFC } from "vue/compiler-sfc";
import { normalizeDependencies } from "../find-dependencies";

/**
 * A script to search for import specifiers.
 *
 * @internal
 */
export interface ScriptSource {
    /** script source code */
    readonly code: string;
    /** script language (`ts`, `tsx`, `js` or `jsx`) */
    readonly lang: string;
    /** filename the script was read from */
    readonly filename: string;
}

/**
 * @internal
 */
export interface DependencyWalkerOptions {
    /**
     * Get all import specifiers (such as `"./foo"`) from a script, including
     * type-only imports, re-exports and dynamic imports.
     */
    getSpecifiers(
        this: void,
        script: ScriptSource,
    ): string[] | Promise<string[]>;

    /**
     * Resolve an import specifier to an absolute filename. Returns `null` if
     * the specifier does not refer to a local file (e.g. a package).
     */
    resolve(
        this: void,
        specifier: string,
        importer: string,
    ): string | null | Promise<string | null>;
}

const scriptExtensions = new Map([
    [".ts", "ts"],
    [".mts", "ts"],
    [".cts", "ts"],
    [".tsx", "tsx"],
    [".js", "js"],
    [".mjs", "js"],
    [".cjs", "js"],
    [".jsx", "jsx"],
]);

/**
 * Get all scripts in a file. Vue SFC files can contain both a regular
 * `<script>` and a `<script setup>` block. Files without scripts (such as
 * json and css) have no dependencies.
 */
async function getScripts(filename: string): Promise<ScriptSource[]> {
    const extension = path.extname(filename);
    if (extension === ".vue") {
        const content = await fs.readFile(filename, "utf8");
        const { descriptor } = parseSFC(content, { filename });
        const blocks = [descriptor.script, descriptor.scriptSetup];
        return blocks
            .filter((it) => it !== null)
            .map((it) => ({
                code: it.content,
                lang: it.lang ?? "js",
                filename,
            }));
    }
    const lang = scriptExtensions.get(extension);
    if (lang) {
        const code = await fs.readFile(filename, "utf8");
        return [{ code, lang, filename }];
    }
    return [];
}

async function findImports(
    filename: string,
    options: DependencyWalkerOptions,
): Promise<string[]> {
    const { getSpecifiers, resolve } = options;
    const scripts = await getScripts(filename);
    const specifiers = await Promise.all(
        scripts.map(async (it) => getSpecifiers(it)),
    );
    const resolved = await Promise.all(
        specifiers.flat().map(async (it) => resolve(it, filename)),
    );
    return resolved.filter((it) => it !== null);
}

/**
 * Find all local files (transitively) imported by a file.
 *
 * @internal
 * @param entry - The file to start searching from.
 * @returns The entry file and all files it imports, relative to the project
 * root.
 */
export async function walkDependencies(
    entry: string,
    options: DependencyWalkerOptions,
): Promise<string[]> {
    const visited = new Set([path.resolve(entry)]);
    let pending = Array.from(visited);
    while (pending.length > 0) {
        const found = await Promise.all(
            pending.map((it) => findImports(it, options)),
        );
        pending = found.flat().filter((it) => !visited.has(it));
        for (const filename of pending) {
            visited.add(filename);
        }
    }
    return normalizeDependencies(visited);
}
