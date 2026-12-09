import { fs as memfs, vol } from "memfs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Cache, NullCache } from "../cache";
import { type DocumentPage } from "../document";
import { type ProcessorContext } from "../processor-context";
import { createMockDocument } from "../utils";
import { nunjucksProcessor } from "./nunjucks-processor";
import { render } from "./render";
import { type RenderOptions } from "./render-options";

vi.mock(import("node:fs"), () => {
    return {
        existsSync: (filePath) => memfs.existsSync(filePath),
    };
});
vi.mock(import("cli-progress"));
/* mocked with a factory as the actual module starts a worker when imported */
vi.mock(import("./render"), () => {
    return {
        render: vi.fn(),
    };
});
vi.mock(import("./render-fingerprints"));

function createMockContext(docs: DocumentPage[]): ProcessorContext {
    return {
        docs,
        log: vi.fn(),
        getAllTemplateBlocks: () => new Map(),
        getAllTemplateData: () => ({}),
        vendors: [],
    } as unknown as ProcessorContext;
}

function createProcessorOptions(
    cache: Cache,
): Parameters<typeof nunjucksProcessor>[0] {
    const options: Partial<RenderOptions> = {
        cache,
        outputFolder: "public",
        templateFolders: [],
    };
    return options as RenderOptions;
}

async function run(cache: Cache, docs: DocumentPage[]): Promise<string[]> {
    const processor = nunjucksProcessor(createProcessorOptions(cache));
    const context = createMockContext(docs);
    const result = await processor.handler?.(context);
    return result ?? [];
}

const foo = createMockDocument("foo", "docs/foo.md", { format: "markdown" });
const bar = createMockDocument("bar", "docs/bar.md", { format: "markdown" });

beforeEach(() => {
    vi.clearAllMocks();
    vol.reset();
    vol.fromJSON({
        "public/foo.html": "",
        "public/bar.html": "",
        "public/foo-example.js": "",
    });
    vi.mocked(render).mockImplementation((doc) => {
        return Promise.resolve(`public/${doc.name}.html`);
    });
});

describe("nunjucksProcessor()", () => {
    it("should render documents missing from the cache", async () => {
        expect.assertions(2);
        const cache = new NullCache();
        const result = await run(cache, [foo, bar]);
        expect(render).toHaveBeenCalledTimes(2);
        expect(result).toEqual(["public/foo.html", "public/bar.html"]);
    });

    it("should not render documents present in the cache", async () => {
        expect.assertions(5);
        const cache: Cache = new NullCache();
        const get = vi.spyOn(cache, "get").mockImplementation((resource) => {
            const output =
                resource === "fs:docs/foo.md" ? ["public/foo.html"] : undefined;
            return Promise.resolve(output);
        });
        const result = await run(cache, [foo, bar]);
        expect(get).toHaveBeenCalledWith("fs:docs/foo.md", "output", {
            deep: true,
        });
        expect(get).toHaveBeenCalledWith("fs:docs/bar.md", "output", {
            deep: true,
        });
        expect(render).toHaveBeenCalledTimes(1);
        expect(render).toHaveBeenCalledWith(
            bar,
            expect.anything(),
            expect.anything(),
        );
        expect(result).toEqual(["public/bar.html"]);
    });

    it("should render documents present in the cache when a generated file is missing", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        vi.spyOn(cache, "get").mockResolvedValue([
            "public/foo.html",
            "public/foo-example.js",
        ]);
        vol.unlinkSync("public/foo-example.js");
        const result = await run(cache, [foo]);
        expect(render).toHaveBeenCalledTimes(1);
        expect(result).toEqual(["public/foo.html"]);
    });

    it("should not render documents present in the cache when all generated files exists", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        vi.spyOn(cache, "get").mockResolvedValue([
            "public/foo.html",
            "public/foo-example.js",
        ]);
        const result = await run(cache, [foo]);
        expect(render).not.toHaveBeenCalled();
        expect(result).toEqual([]);
    });
});
