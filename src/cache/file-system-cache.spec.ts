import { fs, vol } from "memfs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FileSystemCache } from "./file-system-cache";

declare module "./cache" {
    interface CacheProperties {
        mockText: string;
        mockList: number[];
    }
}

/* @ts-expect-error -- technical debt: memfs is not 100% type compatible */
vi.mock(import("node:fs/promises"), () => {
    return {
        default: fs.promises,
    };
});

const cacheFolder = "temp/cache";

/**
 * Advance the clock and modify a file, giving the file a new mtime.
 */
function modifyFile(filePath: string): void {
    vi.advanceTimersByTime(1000);
    vol.writeFileSync(filePath, "modified");
    vi.advanceTimersByTime(1000);
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
    vol.reset();
    vol.fromJSON({
        "docs/foo.md": "foo",
        "docs/bar.md": "bar",
        "docs/example.vue": "example",
        "src/shared.ts": "shared",
    });
    vi.advanceTimersByTime(1000);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("get()", () => {
    it("should return undefined when there is no record", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBeUndefined();
    });

    it("should return the stored value", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "value");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("value");
    });

    it("should store records separately for each resource and property", async () => {
        expect.assertions(4);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "foo");
        await cache.set("fs:docs/foo.md", "mockList", [1, 2, 3]);
        await cache.set("fs:docs/bar.md", "mockText", "bar");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("foo");
        expect(await cache.get("fs:docs/foo.md", "mockList")).toEqual([
            1, 2, 3,
        ]);
        expect(await cache.get("fs:docs/bar.md", "mockText")).toBe("bar");
        expect(await cache.get("fs:docs/bar.md", "mockList")).toBeUndefined();
    });

    it("should replace the previous value", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "first");
        await cache.set("fs:docs/foo.md", "mockText", "second");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("second");
    });

    it("should return undefined when the file was modified after the record was stored", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "value");
        modifyFile("docs/foo.md");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBeUndefined();
    });

    it("should return undefined when the file does not exist", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/missing.md", "mockText", "value");
        expect(
            await cache.get("fs:docs/missing.md", "mockText"),
        ).toBeUndefined();
    });

    it("should return undefined when the resource is a directory", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs", "mockText", "value");
        expect(await cache.get("fs:docs", "mockText")).toBeUndefined();
    });

    it("should return the value again when stored after the file was modified", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "old");
        modifyFile("docs/foo.md");
        await cache.set("fs:docs/foo.md", "mockText", "new");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("new");
    });

    it("should ignore modified dependencies by default", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "value");
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        modifyFile("docs/example.vue");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("value");
    });

    it("should return the value when deep and no dependency is modified", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "value");
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        expect(
            await cache.get("fs:docs/foo.md", "mockText", { deep: true }),
        ).toBe("value");
    });

    it("should return undefined when deep and a dependency is modified", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "value");
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        modifyFile("docs/example.vue");
        expect(
            await cache.get("fs:docs/foo.md", "mockText", { deep: true }),
        ).toBeUndefined();
    });

    it("should return undefined when deep and an indirect dependency is modified", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "value");
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        await cache.set("fs:docs/example.vue", "dependencies", [
            "fs:src/shared.ts",
        ]);
        modifyFile("src/shared.ts");
        expect(
            await cache.get("fs:docs/foo.md", "mockText", { deep: true }),
        ).toBeUndefined();
    });

    it("should return undefined when deep and a dependency does not exist", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "value");
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/missing.vue",
        ]);
        expect(
            await cache.get("fs:docs/foo.md", "mockText", { deep: true }),
        ).toBeUndefined();
    });
});

describe("setFingerprint()", () => {
    it("should return undefined for a resource without fingerprint", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("virtual:navigation", "mockText", "value");
        expect(
            await cache.get("virtual:navigation", "mockText"),
        ).toBeUndefined();
    });

    it("should return the value while the fingerprint is unchanged", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.setFingerprint("virtual:navigation", "abc");
        await cache.set("virtual:navigation", "mockText", "value");
        vi.advanceTimersByTime(1000);
        await cache.setFingerprint("virtual:navigation", "abc");
        expect(await cache.get("virtual:navigation", "mockText")).toBe("value");
    });

    it("should return undefined when the fingerprint has changed", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.setFingerprint("virtual:navigation", "abc");
        await cache.set("virtual:navigation", "mockText", "value");
        vi.advanceTimersByTime(1000);
        await cache.setFingerprint("virtual:navigation", "def");
        expect(
            await cache.get("virtual:navigation", "mockText"),
        ).toBeUndefined();
    });

    it("should make resources depending on the resource stale when deep", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        await cache.setFingerprint("virtual:navigation", "abc");
        await cache.set("fs:docs/foo.md", "mockText", "value");
        await cache.set("fs:docs/foo.md", "dependencies", [
            "virtual:navigation",
        ]);
        vi.advanceTimersByTime(1000);
        await cache.setFingerprint("virtual:navigation", "def");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("value");
        expect(
            await cache.get("fs:docs/foo.md", "mockText", { deep: true }),
        ).toBeUndefined();
    });
});

describe("getOrInsert()", () => {
    it("should store and return the value when there is no record", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        const result = await cache.getOrInsert(
            "fs:docs/foo.md",
            "mockText",
            "value",
        );
        expect(result).toBe("value");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("value");
    });

    it("should return the existing value", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "existing");
        const result = await cache.getOrInsert(
            "fs:docs/foo.md",
            "mockText",
            "value",
        );
        expect(result).toBe("existing");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("existing");
    });
});

describe("getOrInsertComputed()", () => {
    it("should compute, store and return the value when there is no record", async () => {
        expect.assertions(3);
        const cache = new FileSystemCache(cacheFolder);
        const compute = vi.fn(() => "computed");
        const result = await cache.getOrInsertComputed(
            "fs:docs/foo.md",
            "mockText",
            compute,
        );
        expect(result).toBe("computed");
        expect(compute).toHaveBeenCalledTimes(1);
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("computed");
    });

    it("should support asynchronous callback", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        const result = await cache.getOrInsertComputed(
            "fs:docs/foo.md",
            "mockText",
            () => Promise.resolve("computed"),
        );
        expect(result).toBe("computed");
    });

    it("should not compute when there is a record", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        const compute = vi.fn(() => "computed");
        await cache.set("fs:docs/foo.md", "mockText", "existing");
        const result = await cache.getOrInsertComputed(
            "fs:docs/foo.md",
            "mockText",
            compute,
        );
        expect(result).toBe("existing");
        expect(compute).not.toHaveBeenCalled();
    });

    it("should compute when the record is stale", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "existing");
        modifyFile("docs/foo.md");
        const result = await cache.getOrInsertComputed(
            "fs:docs/foo.md",
            "mockText",
            () => "computed",
        );
        expect(result).toBe("computed");
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("computed");
    });

    it("should compute when deep and a dependency is modified", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "existing");
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        modifyFile("docs/example.vue");
        const result = await cache.getOrInsertComputed(
            "fs:docs/foo.md",
            "mockText",
            () => "computed",
            { deep: true },
        );
        expect(result).toBe("computed");
    });

    it("should be stale when the file is modified while computing", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache(cacheFolder);
        await cache.getOrInsertComputed("fs:docs/foo.md", "mockText", () => {
            modifyFile("docs/foo.md");
            return "computed";
        });
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBeUndefined();
    });
});

describe("flush()", () => {
    async function createCache(): Promise<FileSystemCache> {
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "mockText", "foo");
        await cache.set("fs:docs/foo.md", "mockList", [1]);
        await cache.set("fs:docs/bar.md", "mockText", "bar");
        await cache.set("fs:docs/bar.md", "mockList", [2]);
        return cache;
    }

    it("should flush a single record", async () => {
        expect.assertions(4);
        const cache = await createCache();
        await cache.flush({ resource: "fs:docs/foo.md", key: "mockText" });
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBeUndefined();
        expect(await cache.get("fs:docs/foo.md", "mockList")).toEqual([1]);
        expect(await cache.get("fs:docs/bar.md", "mockText")).toBe("bar");
        expect(await cache.get("fs:docs/bar.md", "mockList")).toEqual([2]);
    });

    it("should flush all properties for a resource", async () => {
        expect.assertions(4);
        const cache = await createCache();
        await cache.flush({ resource: "fs:docs/foo.md" });
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBeUndefined();
        expect(await cache.get("fs:docs/foo.md", "mockList")).toBeUndefined();
        expect(await cache.get("fs:docs/bar.md", "mockText")).toBe("bar");
        expect(await cache.get("fs:docs/bar.md", "mockList")).toEqual([2]);
    });

    it("should flush a property for all resources", async () => {
        expect.assertions(4);
        const cache = await createCache();
        await cache.flush({ key: "mockText" });
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBeUndefined();
        expect(await cache.get("fs:docs/foo.md", "mockList")).toEqual([1]);
        expect(await cache.get("fs:docs/bar.md", "mockText")).toBeUndefined();
        expect(await cache.get("fs:docs/bar.md", "mockList")).toEqual([2]);
    });

    it("should flush the entire cache", async () => {
        expect.assertions(4);
        const cache = await createCache();
        await cache.flush();
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBeUndefined();
        expect(await cache.get("fs:docs/foo.md", "mockList")).toBeUndefined();
        expect(await cache.get("fs:docs/bar.md", "mockText")).toBeUndefined();
        expect(await cache.get("fs:docs/bar.md", "mockList")).toBeUndefined();
    });

    it("should ignore records which does not exist", async () => {
        expect.assertions(1);
        const cache = await createCache();
        await cache.flush({ resource: "fs:docs/missing.md", key: "mockText" });
        await cache.flush({ resource: "fs:docs/missing.md" });
        expect(await cache.get("fs:docs/foo.md", "mockText")).toBe("foo");
    });

    it("should remove dependencies when flushed", async () => {
        expect.assertions(4);
        const cache = await createCache();
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        await cache.set("fs:docs/bar.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        await cache.flush({ resource: "fs:docs/foo.md", key: "mockText" });
        expect(
            new Set(await cache.getDependents("fs:docs/example.vue")),
        ).toEqual(new Set(["fs:docs/foo.md", "fs:docs/bar.md"]));
        await cache.flush({ resource: "fs:docs/foo.md" });
        expect(await cache.getDependents("fs:docs/example.vue")).toEqual([
            "fs:docs/bar.md",
        ]);
        await cache.flush({ key: "dependencies" });
        expect(await cache.getDependents("fs:docs/example.vue")).toEqual([]);
        expect(await cache.getDependencies("fs:docs/bar.md")).toEqual([]);
    });
});

describe("dependencies", () => {
    it("should lookup dependencies of a resource", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        await cache.set("fs:docs/example.vue", "dependencies", [
            "fs:src/shared.ts",
        ]);
        expect(await cache.getDependencies("fs:docs/foo.md")).toEqual([
            "fs:docs/example.vue",
        ]);
        expect(
            await cache.getDependencies("fs:docs/foo.md", { recursive: true }),
        ).toEqual(["fs:docs/example.vue", "fs:src/shared.ts"]);
    });

    it("should lookup resources depending on a resource", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        await cache.set("fs:docs/example.vue", "dependencies", [
            "fs:src/shared.ts",
        ]);
        expect(await cache.getDependents("fs:src/shared.ts")).toEqual([
            "fs:docs/example.vue",
        ]);
        expect(
            await cache.getDependents("fs:src/shared.ts", { recursive: true }),
        ).toEqual(["fs:docs/example.vue", "fs:docs/foo.md"]);
    });

    it("should replace dependencies when stored again", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache(cacheFolder);
        await cache.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        await cache.set("fs:docs/foo.md", "dependencies", ["fs:src/shared.ts"]);
        expect(await cache.getDependents("fs:docs/example.vue")).toEqual([]);
        expect(await cache.getDependents("fs:src/shared.ts")).toEqual([
            "fs:docs/foo.md",
        ]);
    });
});

describe("save()", () => {
    it("should persist records between instances", async () => {
        expect.assertions(2);
        const first = new FileSystemCache(cacheFolder);
        await first.set("fs:docs/foo.md", "mockText", "value");
        await first.set("fs:docs/foo.md", "mockList", [1, 2, 3]);
        await first.save();
        const second = new FileSystemCache(cacheFolder);
        expect(await second.get("fs:docs/foo.md", "mockText")).toBe("value");
        expect(await second.get("fs:docs/foo.md", "mockList")).toEqual([
            1, 2, 3,
        ]);
    });

    it("should persist dependencies between instances", async () => {
        expect.assertions(2);
        const first = new FileSystemCache(cacheFolder);
        await first.set("fs:docs/foo.md", "dependencies", [
            "fs:docs/example.vue",
        ]);
        await first.save();
        const second = new FileSystemCache(cacheFolder);
        expect(await second.getDependencies("fs:docs/foo.md")).toEqual([
            "fs:docs/example.vue",
        ]);
        expect(await second.getDependents("fs:docs/example.vue")).toEqual([
            "fs:docs/foo.md",
        ]);
    });

    it("should persist fingerprints between instances", async () => {
        expect.assertions(2);
        const first = new FileSystemCache(cacheFolder);
        await first.setFingerprint("virtual:navigation", "abc");
        await first.set("virtual:navigation", "mockText", "value");
        await first.save();
        vi.advanceTimersByTime(1000);
        const second = new FileSystemCache(cacheFolder);
        await second.setFingerprint("virtual:navigation", "abc");
        expect(await second.get("virtual:navigation", "mockText")).toBe(
            "value",
        );
        await second.setFingerprint("virtual:navigation", "def");
        expect(
            await second.get("virtual:navigation", "mockText"),
        ).toBeUndefined();
    });

    it("should detect files modified between instances", async () => {
        expect.assertions(1);
        const first = new FileSystemCache(cacheFolder);
        await first.set("fs:docs/foo.md", "mockText", "value");
        await first.save();
        modifyFile("docs/foo.md");
        const second = new FileSystemCache(cacheFolder);
        expect(await second.get("fs:docs/foo.md", "mockText")).toBeUndefined();
    });

    it("should not persist anything unless saved", async () => {
        expect.assertions(1);
        const first = new FileSystemCache(cacheFolder);
        await first.set("fs:docs/foo.md", "mockText", "value");
        const second = new FileSystemCache(cacheFolder);
        expect(await second.get("fs:docs/foo.md", "mockText")).toBeUndefined();
    });

    it("should persist flushed records between instances", async () => {
        expect.assertions(1);
        const first = new FileSystemCache(cacheFolder);
        await first.set("fs:docs/foo.md", "mockText", "value");
        await first.save();
        await first.flush();
        await first.save();
        const second = new FileSystemCache(cacheFolder);
        expect(await second.get("fs:docs/foo.md", "mockText")).toBeUndefined();
    });

    it("should start with an empty cache when the stored cache is unreadable", async () => {
        expect.assertions(2);
        const first = new FileSystemCache(cacheFolder);
        await first.set("fs:docs/foo.md", "mockText", "value");
        await first.save();
        const files = Object.keys(vol.toJSON(cacheFolder));
        for (const filePath of files) {
            vol.writeFileSync(filePath, "garbage");
        }
        const second = new FileSystemCache(cacheFolder);
        expect(await second.get("fs:docs/foo.md", "mockText")).toBeUndefined();
        await second.set("fs:docs/foo.md", "mockText", "new");
        expect(await second.get("fs:docs/foo.md", "mockText")).toBe("new");
    });

    it("should start with an empty cache when the stored cache has another version", async () => {
        expect.assertions(3);
        const first = new FileSystemCache(cacheFolder);
        await first.set("fs:docs/foo.md", "mockText", "value");
        await first.save();
        const files = vol.toJSON(cacheFolder);
        for (const [filePath, content] of Object.entries(files)) {
            const stored = JSON.parse(content ?? "{}") as { version: number };
            expect(stored.version).toBeTypeOf("number");
            stored.version += 1;
            vol.writeFileSync(filePath, JSON.stringify(stored));
        }
        const second = new FileSystemCache(cacheFolder);
        expect(await second.get("fs:docs/foo.md", "mockText")).toBeUndefined();
        await second.set("fs:docs/foo.md", "mockText", "new");
        expect(await second.get("fs:docs/foo.md", "mockText")).toBe("new");
    });
});
