import { type Cache, fileResource } from "../cache";

/**
 * Flush the cache for the given files and everything depending on them.
 *
 * @internal
 * @param cache - The cache to flush.
 * @param filePaths - The files which has been modified.
 * @returns The resources depending on the modified files.
 */
export async function invalidate(
    cache: Cache,
    filePaths: string[],
): Promise<string[]> {
    const modified = filePaths.map((it) => fileResource(it));
    const dependents = await Promise.all(
        modified.map((it) => cache.getDependents(it, { recursive: true })),
    );
    const affected = new Set([...modified, ...dependents.flat()]);
    for (const resource of affected) {
        await cache.flush({ resource });
    }
    return Array.from(affected.difference(new Set(modified)));
}
