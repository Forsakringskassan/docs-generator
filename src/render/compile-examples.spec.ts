import { fs, vol } from "memfs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FileSystemCache } from "../cache";
import { type CompileResult, type ExampleCompileTask } from "../examples";
import {
    type CompileExamplesOptions,
    compileExamples,
} from "./compile-examples";

/* @ts-expect-error -- technical debt: memfs is not 100% type compatible */
vi.mock(import("node:fs/promises"), () => {
    return {
        default: fs.promises,
    };
});

function createTask(name: string, sourcecode: string): ExampleCompileTask {
    return {
        outputFile: `${name}.js`,
        sourcecode,
        sourceFile: `docs/${name}.vue`,
        parent: "docs/foo.md",
    };
}

/**
 * Mock compiling examples: writes the output file and reports the example
 * file and `src/shared.ts` as the files each example was compiled from.
 */
const compile = vi.fn<CompileExamplesOptions["compile"]>((options) => {
    const results = options.tasks.map((task): CompileResult => {
        vol.writeFileSync(`${options.outputFolder}/${task.outputFile}`, "");
        return { ...task, inputs: new Set([task.sourceFile, "src/shared.ts"]) };
    });
    return Promise.resolve(results);
});

function createOptions(
    cache: FileSystemCache,
    tasks: ExampleCompileTask[],
): CompileExamplesOptions {
    return {
        cache,
        outputFolder: "public/docs",
        external: ["vue"],
        tasks,
        compile,
    };
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
    vi.clearAllMocks();
    vol.reset();
    vol.fromJSON({
        "docs/a.vue": "",
        "docs/b.vue": "",
        "src/shared.ts": "",
        "public/docs/.keep": "",
    });
    vi.advanceTimersByTime(1000);
});

afterEach(() => {
    vi.useRealTimers();
});

describe("compileExamples()", () => {
    it("should compile examples missing from the cache", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache("temp/cache");
        const tasks = [createTask("a", "a"), createTask("b", "b")];
        const result = await compileExamples(createOptions(cache, tasks));
        expect(compile).toHaveBeenCalledExactlyOnceWith({
            outputFolder: "public/docs",
            external: ["vue"],
            tasks,
        });
        expect(result).toEqual(["fs:public/docs/a.js", "fs:public/docs/b.js"]);
    });

    it("should not compile examples present in the cache", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache("temp/cache");
        const tasks = [createTask("a", "a"), createTask("b", "b")];
        await compileExamples(createOptions(cache, tasks));
        compile.mockClear();
        vi.advanceTimersByTime(1000);
        const result = await compileExamples(createOptions(cache, tasks));
        expect(compile).not.toHaveBeenCalled();
        expect(result).toEqual(["fs:public/docs/a.js", "fs:public/docs/b.js"]);
    });

    it("should only compile examples with modified sourcecode", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache("temp/cache");
        const a = createTask("a", "a");
        await compileExamples(createOptions(cache, [a, createTask("b", "b")]));
        compile.mockClear();
        const modified = createTask("b", "modified");
        await compileExamples(createOptions(cache, [a, modified]));
        expect(compile).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ tasks: [modified] }),
        );
    });

    it("should compile examples when external libraries changes", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache("temp/cache");
        const tasks = [createTask("a", "a")];
        await compileExamples(createOptions(cache, tasks));
        compile.mockClear();
        await compileExamples({
            ...createOptions(cache, tasks),
            external: ["vue", "other"],
        });
        expect(compile).toHaveBeenCalledTimes(1);
    });

    it("should compile examples when a file it was compiled from is modified", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache("temp/cache");
        const tasks = [createTask("a", "a")];
        await compileExamples(createOptions(cache, tasks));
        compile.mockClear();
        vi.advanceTimersByTime(1000);
        vol.writeFileSync("src/shared.ts", "modified");
        vi.advanceTimersByTime(1000);
        await compileExamples(createOptions(cache, tasks));
        expect(compile).toHaveBeenCalledTimes(1);
    });

    it("should not compile examples when only the file containing the example is modified", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache("temp/cache");
        const tasks = [createTask("a", "a")];
        await compileExamples(createOptions(cache, tasks));
        compile.mockClear();
        vi.advanceTimersByTime(1000);
        vol.writeFileSync("docs/a.vue", "modified");
        vi.advanceTimersByTime(1000);
        await compileExamples(createOptions(cache, tasks));
        expect(compile).not.toHaveBeenCalled();
    });

    it("should compile examples when the output file is missing", async () => {
        expect.assertions(1);
        const cache = new FileSystemCache("temp/cache");
        const tasks = [createTask("a", "a")];
        await compileExamples(createOptions(cache, tasks));
        compile.mockClear();
        vol.unlinkSync("public/docs/a.js");
        await compileExamples(createOptions(cache, tasks));
        expect(compile).toHaveBeenCalledTimes(1);
    });

    it("should store the files an example was compiled from as dependencies", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache("temp/cache");
        await compileExamples(createOptions(cache, [createTask("a", "a")]));
        expect(await cache.getDependencies("fs:public/docs/a.js")).toEqual([
            "fs:src/shared.ts",
        ]);
        expect(await cache.getDependents("fs:src/shared.ts")).toEqual([
            "fs:public/docs/a.js",
        ]);
    });

    it("should not compile anything without examples", async () => {
        expect.assertions(2);
        const cache = new FileSystemCache("temp/cache");
        const result = await compileExamples(createOptions(cache, []));
        expect(compile).not.toHaveBeenCalled();
        expect(result).toEqual([]);
    });
});
