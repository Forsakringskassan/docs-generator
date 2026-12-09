import { describe, expect, it, vi } from "vitest";
import { type Cache } from "./cache";
import { NullCache } from "./null-cache";

describe("NullCache", () => {
    it("should never return a stored value", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        await cache.set("fs:docs/foo.md", "dependencies", ["fs:docs/a.vue"]);
        expect(
            await cache.get("fs:docs/foo.md", "dependencies"),
        ).toBeUndefined();
        expect(
            await cache.get("fs:docs/foo.md", "dependencies", { deep: true }),
        ).toBeUndefined();
    });

    it("should always return the given value from getOrInsert()", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        const first = await cache.getOrInsert(
            "fs:docs/foo.md",
            "dependencies",
            ["first"],
        );
        const second = await cache.getOrInsert(
            "fs:docs/foo.md",
            "dependencies",
            ["second"],
        );
        expect(first).toEqual(["first"]);
        expect(second).toEqual(["second"]);
    });

    it("should always compute the value from getOrInsertComputed()", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        const compute = vi.fn(() => ["computed"]);
        await cache.getOrInsertComputed(
            "fs:docs/foo.md",
            "dependencies",
            compute,
        );
        const result = await cache.getOrInsertComputed(
            "fs:docs/foo.md",
            "dependencies",
            compute,
        );
        expect(result).toEqual(["computed"]);
        expect(compute).toHaveBeenCalledTimes(2);
    });

    it("should not track dependencies", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        await cache.set("fs:docs/foo.md", "dependencies", ["fs:docs/a.vue"]);
        expect(await cache.getDependencies("fs:docs/foo.md")).toEqual([]);
        expect(await cache.getDependents("fs:docs/a.vue")).toEqual([]);
    });

    it("should accept flush and fingerprints", async () => {
        expect.assertions(1);
        const cache: Cache = new NullCache();
        await cache.setFingerprint("virtual:navigation", "abc");
        await cache.flush();
        await cache.flush({ resource: "fs:docs/foo.md" });
        expect(
            await cache.get("virtual:navigation", "dependencies"),
        ).toBeUndefined();
    });
});
