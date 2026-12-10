import { fs, vol } from "memfs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FileSystemCache } from "./file-system-cache";
import { flushOnLockfileChange } from "./flush-on-lockfile-change";

/* @ts-expect-error -- technical debt: memfs is not 100% type compatible */
vi.mock(import("node:fs/promises"), () => {
    return {
        default: fs.promises,
    };
});

const cacheFolder = "temp/cache";
const resource = "fs:docs/foo.md";

/**
 * Advance the clock and write the lockfile.
 */
function writeLockfile(lockfileVersion: number): void {
    vi.advanceTimersByTime(1000);
    vol.writeFileSync("package-lock.json", JSON.stringify({ lockfileVersion }));
    vi.advanceTimersByTime(1000);
}

/**
 * Create a cache with a record, as left by a previous build.
 */
async function createCache(): Promise<FileSystemCache> {
    const cache = new FileSystemCache(cacheFolder);
    await flushOnLockfileChange(cache);
    await cache.set(resource, "dependencies", ["fs:docs/bar.md"]);
    return cache;
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
    vol.reset();
    vol.fromJSON({
        "docs/foo.md": "foo",
        "docs/bar.md": "bar",
        "package-lock.json": JSON.stringify({ lockfileVersion: 3 }),
    });
});

afterEach(() => {
    vi.useRealTimers();
});

describe("flushOnLockfileChange()", () => {
    it("should keep the cache when the lockfile is unchanged", async () => {
        expect.assertions(1);
        const cache = await createCache();
        await flushOnLockfileChange(cache);
        expect(await cache.get(resource, "dependencies")).toEqual([
            "fs:docs/bar.md",
        ]);
    });

    it("should keep the cache when the lockfile is written with the same content", async () => {
        expect.assertions(1);
        const cache = await createCache();
        writeLockfile(3);
        await flushOnLockfileChange(cache);
        expect(await cache.get(resource, "dependencies")).toEqual([
            "fs:docs/bar.md",
        ]);
    });

    it("should flush the cache when the lockfile has changed", async () => {
        expect.assertions(2);
        const cache = await createCache();
        writeLockfile(4);
        await flushOnLockfileChange(cache);
        expect(await cache.get(resource, "dependencies")).toBeUndefined();
        expect(await cache.getDependents("fs:docs/bar.md")).toEqual([]);
    });

    it("should only flush the cache once for each change", async () => {
        expect.assertions(1);
        const cache = await createCache();
        writeLockfile(4);
        await flushOnLockfileChange(cache);
        await cache.set(resource, "dependencies", ["fs:docs/bar.md"]);
        await flushOnLockfileChange(cache);
        expect(await cache.get(resource, "dependencies")).toEqual([
            "fs:docs/bar.md",
        ]);
    });

    it("should detect a change made between two builds", async () => {
        expect.assertions(1);
        const previous = await createCache();
        await previous.save();
        writeLockfile(4);
        const cache = new FileSystemCache(cacheFolder);
        await flushOnLockfileChange(cache);
        expect(await cache.get(resource, "dependencies")).toBeUndefined();
    });

    it("should keep the cache when there is no lockfile", async () => {
        expect.assertions(1);
        const cache = await createCache();
        vol.unlinkSync("package-lock.json");
        await flushOnLockfileChange(cache);
        expect(await cache.get(resource, "dependencies")).toEqual([
            "fs:docs/bar.md",
        ]);
    });
});
