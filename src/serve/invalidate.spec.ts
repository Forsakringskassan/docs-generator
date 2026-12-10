import { fs, vol } from "memfs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FileSystemCache } from "../cache";
import { invalidate } from "./invalidate";

/* @ts-expect-error -- technical debt: memfs is not 100% type compatible */
vi.mock(import("node:fs/promises"), () => {
    return {
        default: fs.promises,
    };
});

async function createCache(): Promise<FileSystemCache> {
    const cache = new FileSystemCache("temp/cache");
    await cache.set("fs:docs/foo.md", "output", ["public/foo.html"]);
    await cache.set("fs:docs/foo.md", "dependencies", ["fs:docs/example.vue"]);
    await cache.set("fs:docs/example.vue", "dependencies", [
        "fs:src/shared.ts",
    ]);
    await cache.set("fs:docs/bar.md", "output", ["public/bar.html"]);
    await cache.set("fs:docs/bar.md", "dependencies", ["fs:docs/other.vue"]);
    return cache;
}

beforeEach(() => {
    vol.reset();
    vol.fromJSON({
        "docs/foo.md": "",
        "docs/bar.md": "",
        "docs/example.vue": "",
        "docs/other.vue": "",
        "src/shared.ts": "",
    });
});

describe("invalidate()", () => {
    it("should flush modified file without dependents", async () => {
        expect.assertions(3);
        const cache = await createCache();
        const dependents = await invalidate(cache, ["docs/foo.md"]);
        expect(dependents).toEqual([]);
        expect(await cache.get("fs:docs/foo.md", "output")).toBeUndefined();
        expect(await cache.get("fs:docs/bar.md", "output")).toEqual([
            "public/bar.html",
        ]);
    });

    it("should flush resources depending on modified file", async () => {
        expect.assertions(3);
        const cache = await createCache();
        const dependents = await invalidate(cache, ["./docs/example.vue"]);
        expect(dependents).toEqual(["fs:docs/foo.md"]);
        expect(await cache.get("fs:docs/foo.md", "output")).toBeUndefined();
        expect(await cache.get("fs:docs/bar.md", "output")).toEqual([
            "public/bar.html",
        ]);
    });

    it("should flush resources indirectly depending on modified file", async () => {
        expect.assertions(2);
        const cache = await createCache();
        const dependents = await invalidate(cache, ["src/shared.ts"]);
        expect(dependents).toEqual(["fs:docs/example.vue", "fs:docs/foo.md"]);
        expect(await cache.get("fs:docs/foo.md", "output")).toBeUndefined();
    });

    it("should handle multiple modified files", async () => {
        expect.assertions(3);
        const cache = await createCache();
        const dependents = await invalidate(cache, [
            "docs/example.vue",
            "docs/other.vue",
            "docs/foo.md",
        ]);
        expect(new Set(dependents)).toEqual(new Set(["fs:docs/bar.md"]));
        expect(await cache.get("fs:docs/foo.md", "output")).toBeUndefined();
        expect(await cache.get("fs:docs/bar.md", "output")).toBeUndefined();
    });

    it("should handle files unknown to the cache", async () => {
        expect.assertions(2);
        const cache = await createCache();
        const dependents = await invalidate(cache, ["docs/unknown.md"]);
        expect(dependents).toEqual([]);
        expect(await cache.get("fs:docs/foo.md", "output")).toEqual([
            "public/foo.html",
        ]);
    });
});
