import path from "node:path";
import { type Metafile } from "esbuild";
import { babelSpecifiers } from "./dependencies/babel-specifiers";
import { resolveRelative } from "./dependencies/resolve-relative";
import { walkDependencies } from "./dependencies/walk-dependencies";
import { type ExampleCompileTask } from "./example-task";

/**
 * @internal
 */
export interface FindDependenciesOptions {
    /** esbuild metafile from compiling the example */
    readonly metafile: Metafile;
}

/**
 * Normalizes a list of filenames to unique paths relative to the project root
 * (current working directory), the same format as returned by `FileMatcher`.
 * Files from `node_modules` are not dependencies of the example (packages are
 * installed by the consumer) and are removed.
 *
 * @internal
 */
export function normalizeDependencies(filenames: Iterable<string>): string[] {
    const cwd = process.cwd();
    const result = new Set<string>();
    for (const filename of filenames) {
        const relative = path.relative(cwd, path.resolve(cwd, filename));
        if (relative.split(path.sep).includes("node_modules")) {
            continue;
        }
        result.add(relative);
    }
    return Array.from(result).toSorted((a, b) => a.localeCompare(b));
}

/**
 * Find all files needed by an example: the example file itself and all local
 * files it (transitively) imports.
 *
 * @internal
 * @returns Filenames relative to the project root.
 */
export async function findDependencies(
    task: ExampleCompileTask,
    _options: FindDependenciesOptions,
): Promise<string[]> {
    return await walkDependencies(task.sourceFile, {
        getSpecifiers: babelSpecifiers,
        resolve: resolveRelative,
    });
}
