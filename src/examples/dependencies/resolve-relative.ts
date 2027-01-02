import { statSync } from "node:fs";
import path from "node:path";

const extensions = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".vue", ".json"];

/* typescript allows importing `.ts` files using the `.js` extension */
const extensionAlias = new Map([
    [".js", [".ts", ".tsx"]],
    [".jsx", [".tsx"]],
    [".mjs", [".mts"]],
    [".cjs", [".cts"]],
]);

function isFile(filename: string): boolean {
    return statSync(filename, { throwIfNoEntry: false })?.isFile() ?? false;
}

function* candidates(filename: string): Generator<string> {
    yield filename;
    const extension = path.extname(filename);
    const stem = filename.slice(0, -extension.length);
    const aliases = extensionAlias.get(extension) ?? [];
    for (const alias of aliases) {
        yield `${stem}${alias}`;
    }
    for (const extension of extensions) {
        yield `${filename}${extension}`;
    }
    for (const extension of extensions) {
        yield path.join(filename, `index${extension}`);
    }
}

/**
 * Resolves relative import specifiers (`./foo` or `../foo`) to an absolute
 * filename. Bare specifiers (packages) are not resolved and `null` is
 * returned.
 *
 * @internal
 */
export function resolveRelative(
    specifier: string,
    importer: string,
): string | null {
    if (!specifier.startsWith("./") && !specifier.startsWith("../")) {
        return null;
    }
    /* strip query such as `?raw` */
    const [request] = specifier.split("?", 1);
    const filename = path.resolve(path.dirname(importer), request);
    return candidates(filename).find(isFile) ?? null;
}
