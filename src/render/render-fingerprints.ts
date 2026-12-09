import fs from "node:fs/promises";
import path from "node:path";
import pkg from "../../package.json" with { type: "json" };
import { type Cache } from "../cache";
import { type NavigationSection } from "../navigation";
import { type TemplateBlockData } from "../processor-context";
import { getIntegrity } from "../utils";
import { templateDirectory } from "./template-directory";

/**
 * Resources every rendered document depends on in addition to its own
 * dependencies.
 *
 * - `virtual:navigation` - the navigation trees.
 * - `virtual:site` - site wide data and options available to templates.
 * - `virtual:templates` - the template files.
 *
 * @internal
 */
export const renderDependencies = [
    "virtual:navigation",
    "virtual:site",
    "virtual:templates",
] as const;

/**
 * @internal
 */
export interface RenderFingerprintOptions {
    nav: { topnav: NavigationSection; sidenav: NavigationSection };
    templateFolders: string[];
    templateBlocks: Map<string, Array<TemplateBlockData<unknown>>>;
    /** Site wide data and options, must be serializable as JSON */
    site: Record<string, unknown>;
}

function fingerprint(value: unknown): string {
    try {
        return getIntegrity(JSON.stringify(value));
    } catch {
        /* a value which cannot be serialized is always considered modified */
        return String(Date.now());
    }
}

/**
 * Template blocks which are not included in the fingerprint.
 *
 * The block from `versionProcessor` contains the build time and commit, if
 * included every document would have to be rendered on every build. A
 * document without changes instead keeps the values from when it was last
 * rendered.
 */
const ignoredBlocks = new Set(["version"]);

function renderBlocks(
    templateBlocks: RenderFingerprintOptions["templateBlocks"],
): unknown[] {
    return Array.from(templateBlocks, ([container, blocks]) => {
        const rendered = blocks
            .filter((it) => !ignoredBlocks.has(it.id))
            .map(({ renderer }) => {
                return "render" in renderer ? renderer.render() : renderer;
            });
        return [container, rendered];
    });
}

async function listTemplates(folder: string): Promise<unknown[]> {
    const entries = await Array.fromAsync(
        fs.glob("**/*", { cwd: folder, withFileTypes: true }),
    );
    const files = entries
        .filter((it) => it.isFile())
        .map((it) => path.join(it.parentPath, it.name))
        .toSorted((a, b) => a.localeCompare(b));
    return Promise.all(
        files.map(async (it) => {
            const stat = await fs.stat(it);
            return [it, stat.mtimeMs];
        }),
    );
}

/**
 * Set the fingerprint for each of the resources in `renderDependencies`.
 *
 * @internal
 */
export async function setRenderFingerprints(
    cache: Cache,
    options: RenderFingerprintOptions,
): Promise<void> {
    const { nav, site, templateBlocks, templateFolders } = options;
    const folders = [...templateFolders, templateDirectory];
    const templates = await Promise.all(folders.map(listTemplates));
    const blocks = renderBlocks(templateBlocks);
    const version = pkg.version;
    await cache.setFingerprint("virtual:navigation", fingerprint(nav));
    await cache.setFingerprint(
        "virtual:site",
        fingerprint({ version, site, blocks }),
    );
    await cache.setFingerprint("virtual:templates", fingerprint(templates));
}
