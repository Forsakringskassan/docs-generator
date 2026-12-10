import fs from "node:fs/promises";
import { getIntegrity } from "../utils";
import { type Cache } from "./cache";

const resource = "virtual:lockfile";

/**
 * Flush the entire cache if the lockfile has changed since the last time this
 * function was called. Records in the cache may have been created by a
 * different version of a dependency and cannot be trusted.
 *
 * Does nothing if the lockfile does not exist.
 *
 * @internal
 * @param cache - The cache to flush.
 * @param filePath - Path to the lockfile.
 */
export async function flushOnLockfileChange(
    cache: Cache,
    filePath: string = "package-lock.json",
): Promise<void> {
    let content: string;
    try {
        content = await fs.readFile(filePath, "utf8");
    } catch {
        return;
    }

    /* the record is stale if the fingerprint differs from when it was stored */
    const fingerprint = getIntegrity(content);
    await cache.setFingerprint(resource, fingerprint);
    const unchanged = await cache.get(resource, "lockfile");
    if (unchanged !== undefined) {
        return;
    }

    await cache.flush();
    await cache.setFingerprint(resource, fingerprint);
    await cache.set(resource, "lockfile", fingerprint);
}
