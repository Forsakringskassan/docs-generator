import { type Dirent } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { beforeEach, expect, it, vi } from "vitest";
import { NullCache } from "../cache";
import { type Document } from "../document";
import { type ProcessorContext } from "../processor-context";
import { createMockDocument } from "../utils";
import { type FileReader, type FileReaderFactory } from "./file-reader";
import { type FileReaderOptions } from "./file-reader-options";
import { fileReaderProcessor } from "./file-reader-processor";
import { type SourceFiles } from "./source-files";

vi.mock(import("node:fs/promises"));

const fileReader = vi.fn<FileReader>().mockImplementation((filename) => {
    const { name } = path.parse(filename);
    return Promise.resolve([createMockDocument(name, filename)]);
});

const options: FileReaderOptions = { cache: new NullCache() };

function noop(): void {
    /* do nothing */
}

function dirent(filename: string): Dirent {
    return {
        isFile: () => true,
        name: path.basename(filename),
        parentPath: path.dirname(filename),
    } as Dirent;
}

function toArray<T>(value: T | T[]): T[] {
    return Array.isArray(value) ? value : [value];
}

async function* toAsyncIterator<U, T>(
    values: U[],
    /* eslint-disable-next-line unicorn/no-unnecessary-parameters -- technical debt */
    fn: (it: U) => T,
): AsyncGenerator<T> {
    /* eslint-disable-next-line @typescript-eslint/await-thenable -- must force result to be async */
    yield* await Array.from(values, fn);
}

function createMockContext(): ProcessorContext {
    const docs: Document[] = [];
    return {
        docs,
        log: vi.fn(),
        error: vi.fn(),
        addDocument(document) {
            for (const doc of toArray(document)) {
                docs.push(doc);
            }
        },
        exampleFileMatcher() {
            return "";
        },
        topnav: {
            key: "root",
            title: "Root",
            path: "/",
            sortorder: 1,
            visible: true,
            children: [],
        },
        sidenav: {
            key: "root",
            title: "Root",
            path: "/",
            sortorder: 1,
            visible: true,
            children: [],
        },
        addResource: noop,
        addVendorAsset: noop,
        addTemplateBlock: noop,
        setSideNavigation: noop,
        setTemplateData: noop,
        setTopNavigation: noop,
        hasTemplate() {
            return false;
        },
        getTemplateData: noop,
        getAllTemplateBlocks() {
            return new Map();
        },
        getAllTemplateData() {
            return {
                assets: {},
                injectHead: [],
                injectBody: [],
            };
        },
        setState: noop,
        getState: noop,
        vendors: [],
        resources: [],
        outputFolder: "",
    } as ProcessorContext;
}

beforeEach(() => {
    vi.clearAllMocks();
});

it("should include all documents by default", async () => {
    expect.assertions(2);
    vi.mocked(fs.glob).mockImplementation(() =>
        toAsyncIterator(["foo.md", "bar.md"], dirent),
    );

    const sourceFiles: SourceFiles[] = [{ include: "*.md", fileReader }];
    const context = createMockContext();
    const processor = fileReaderProcessor(sourceFiles, options);
    await processor.handler?.(context);

    expect(context.docs).toHaveLength(2);
    expect(context.docs).toEqual([
        expect.objectContaining({ name: "foo" }),
        expect.objectContaining({ name: "bar" }),
    ]);
});

it("should exclude documents rejected by filter", async () => {
    expect.assertions(2);
    vi.mocked(fs.glob).mockImplementation(() =>
        toAsyncIterator(["foo.md", "bar.md"], dirent),
    );

    const filter = vi.fn((doc: Document) => doc.name === "foo");
    const sourceFiles: SourceFiles[] = [
        { include: "*.md", fileReader, filter },
    ];
    const context = createMockContext();
    const processor = fileReaderProcessor(sourceFiles, options);
    await processor.handler?.(context);

    expect(context.docs).toHaveLength(1);
    expect(context.docs).toEqual([expect.objectContaining({ name: "foo" })]);
});

it("should run filter before transform", async () => {
    expect.assertions(2);
    vi.mocked(fs.glob).mockImplementation(() =>
        toAsyncIterator(["foo.md", "bar.md"], dirent),
    );

    const transform = vi.fn((doc: Document) => doc);
    const sourceFiles: SourceFiles[] = [
        {
            include: "*.md",
            fileReader,
            filter(doc) {
                return doc.name === "foo";
            },
            transform,
        },
    ];
    const context = createMockContext();
    const processor = fileReaderProcessor(sourceFiles, options);
    await processor.handler?.(context);
    expect(transform).toHaveBeenCalledTimes(1);
    expect(transform).toHaveBeenCalledWith(
        expect.objectContaining({
            name: "foo",
        }),
    );
});

it("should resolve factories with generator options before filtering and transforming", async () => {
    expect.assertions(5);
    vi.mocked(fs.glob).mockImplementation(() =>
        toAsyncIterator(["foo.md"], dirent),
    );
    const document = createMockDocument("foo", "foo.md");
    const factory = vi.fn<FileReaderFactory>().mockResolvedValue([document]);
    const reader = vi.fn<FileReader>().mockReturnValue(factory);
    const filter = vi.fn(() => true);
    const transformed = { ...document, name: "transformed" };
    const transform = vi.fn(() => transformed);
    const context = createMockContext();
    const processor = fileReaderProcessor(
        [
            {
                include: "*.md",
                basePath: "docs",
                fileReader: reader,
                filter,
                transform,
            },
        ],
        options,
    );

    await processor.handler?.(context);

    expect(reader).toHaveBeenCalledWith("foo.md", "docs");
    expect(factory).toHaveBeenCalledExactlyOnceWith(options);
    expect(filter).toHaveBeenCalledWith(document, 0, [document]);
    expect(transform).toHaveBeenCalledWith(document);
    expect(context.docs).toEqual([transformed]);
});

it("should propagate factory failures", async () => {
    expect.assertions(1);
    vi.mocked(fs.glob).mockImplementation(() =>
        toAsyncIterator(["foo.md"], dirent),
    );
    const error = new Error("Cannot read file");
    const factory = vi.fn<FileReaderFactory>().mockRejectedValue(error);
    const processor = fileReaderProcessor(
        [{ include: "*.md", fileReader: () => factory }],
        options,
    );

    await expect(processor.handler?.(createMockContext())).rejects.toBe(error);
});

it("should support promise-returning and factory readers together", async () => {
    expect.assertions(2);
    vi.mocked(fs.glob).mockImplementation(() =>
        toAsyncIterator(["foo.md", "bar.md"], dirent),
    );
    const factory = vi
        .fn<FileReaderFactory>()
        .mockResolvedValue([createMockDocument("bar", "bar.md")]);
    const reader: FileReader = (filename) => {
        return filename === "foo.md" ? fileReader(filename) : factory;
    };
    const context = createMockContext();
    const processor = fileReaderProcessor(
        [{ include: "*.md", fileReader: reader }],
        options,
    );

    await processor.handler?.(context);

    expect(factory).toHaveBeenCalledExactlyOnceWith(options);
    expect(context.docs.map((doc) => doc.name)).toEqual(["foo", "bar"]);
});
