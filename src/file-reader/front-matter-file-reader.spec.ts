import { fs, vol } from "memfs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Cache, NullCache } from "../cache";
import { type DocumentAttributes, type DocumentOutline } from "../document";
import {
    frontMatterFileReader,
    getDocumentAlias,
    parseFile,
} from "./front-matter-file-reader";

/* @ts-expect-error -- technical debt: memfs is not 100% type compatible */
vi.mock(import("node:fs/promises"), () => {
    return {
        default: fs.promises,
    };
});

beforeEach(() => {
    vol.reset();
});

describe("getDocumentAlias()", () => {
    it("should use explicit alias as alias (string)", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            alias: "foobar",
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual(["foobar"]);
    });

    it("should use explicit alias as alias (string[])", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            alias: ["foo", "bar"],
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual(["foo", "bar"]);
    });

    it("should use component name as alias (string)", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            component: "MyAwesomeComponent",
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual(["component:MyAwesomeComponent"]);
    });

    it("should use component name as alias (string[])", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            component: ["MyAwesomeComponent", "MyOtherComponent"],
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual([
            "component:MyAwesomeComponent",
            "component:MyOtherComponent",
        ]);
    });

    it("should use component name as alias (component)", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            component: {
                name: "MyAwesomeComponent",
            },
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual(["component:MyAwesomeComponent"]);
    });

    it("should use component name as alias (component[])", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            component: [
                { name: "MyAwesomeComponent" },
                { name: "MyOtherComponent" },
            ],
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual([
            "component:MyAwesomeComponent",
            "component:MyOtherComponent",
        ]);
    });

    it("should use component name as alias (mixed array)", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            component: ["MyAwesomeComponent", { name: "MyOtherComponent" }],
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual([
            "component:MyAwesomeComponent",
            "component:MyOtherComponent",
        ]);
    });

    it("should combine sources", () => {
        expect.assertions(1);
        const attr: DocumentAttributes = {
            alias: ["foo"],
            component: ["bar"],
        };
        const alias = Array.from(getDocumentAlias(attr));
        expect(alias).toEqual(["foo", "component:bar"]);
    });
});

describe("fileInfo", () => {
    it("should generate fileInfo for index.md", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile(
            "src/components/foo/index.md",
            "src",
            "",
        );
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "src/components/foo/index.md",
              "name": "index",
              "outputName": "index.html",
              "path": "./components/foo",
            }
        `);
    });

    it("should generate fileInfo for child.md", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile(
            "src/components/foo/child.md",
            "src",
            "",
        );
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "src/components/foo/child.md",
              "name": "child",
              "outputName": "child.html",
              "path": "./components/foo",
            }
        `);
    });

    it("should rename file named same as parent directory", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile("src/components/foo/foo.md", "src", "");
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "src/components/foo/foo.md",
              "name": "index",
              "outputName": "index.html",
              "path": "./components/foo",
            }
        `);
    });

    it("should rename readme", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile(
            "src/components/foo/README.md",
            "src",
            "",
        );
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "src/components/foo/README.md",
              "name": "index",
              "outputName": "index.html",
              "path": "./components/foo",
            }
        `);
    });

    it("should normalize windows backslashes", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile(
            "src\\components\\foo\\index.md",
            "src",
            "",
        );
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "src/components/foo/index.md",
              "name": "index",
              "outputName": "index.html",
              "path": "./components/foo",
            }
        `);
    });

    it("should handle empty basePath", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile("components/foo/index.md", "", "");
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "components/foo/index.md",
              "name": "index",
              "outputName": "index.html",
              "path": "./components/foo",
            }
        `);
    });

    it("should handle files directly under basePath", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile("index.md", "", "");
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "index.md",
              "name": "index",
              "outputName": "index.html",
              "path": ".",
            }
        `);
    });

    it("should handle single level directory", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile("foo/index.md", "", "");
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "foo/index.md",
              "name": "index",
              "outputName": "index.html",
              "path": "./foo",
            }
        `);
    });

    it("should handle index.md in root", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile("index.md", "", "");
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "index.md",
              "name": "index",
              "outputName": "index.html",
              "path": ".",
            }
        `);
    });

    it("should handle readme.md in root", () => {
        expect.assertions(1);
        const { fileInfo } = parseFile("README.md", "", "");
        expect(fileInfo).toMatchInlineSnapshot(`
            {
              "fullPath": "README.md",
              "name": "index",
              "outputName": "index.html",
              "path": ".",
            }
        `);
    });
});

describe("line endings", () => {
    it("should normalize LF", () => {
        expect.assertions(1);
        const markdown = "foo\nbar\nbaz\n";
        const { body } = parseFile("foo.md", "", markdown);
        expect(body).toBe("foo\nbar\nbaz\n");
    });

    it("should normalize CRLF", () => {
        expect.assertions(1);
        const markdown = "foo\r\nbar\r\nbaz\r\n";
        const { body } = parseFile("foo.md", "", markdown);
        expect(body).toBe("foo\nbar\nbaz\n");
    });
});

describe("trailing newline", () => {
    it("should normalize omitted newline", () => {
        expect.assertions(1);
        const markdown = "foo";
        const { body } = parseFile("foo.md", "", markdown);
        expect(body).toBe("foo\n");
    });

    it("should normalize included newline", () => {
        expect.assertions(1);
        const markdown = "foo\n";
        const { body } = parseFile("foo.md", "", markdown);
        expect(body).toBe("foo\n");
    });
});

describe("frontMatterFileReader()", () => {
    const cachedOutline: DocumentOutline = [
        { title: "Cached", rank: 1, anchor: "cached", subheadings: [] },
    ];
    const generatedOutline: DocumentOutline = [
        { title: "Heading", rank: 1, anchor: "heading", subheadings: [] },
    ];

    beforeEach(() => {
        vol.fromJSON({
            "docs/foo.md": "---\ntitle: Foo\n---\n\n# Heading\n",
        });
    });

    it("should read document", async () => {
        expect.assertions(4);
        const cache = new NullCache();
        const reader = frontMatterFileReader("docs/foo.md", "docs");
        const docs = await reader({ cache });
        expect(docs).toHaveLength(1);
        expect(docs[0].id).toBe("fs:docs/foo.md");
        expect(docs[0].attributes.title).toBe("Foo");
        expect(docs[0].body).toBe("# Heading\n");
    });

    it("should generate and store outline when missing from the cache", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        const set = vi.spyOn(cache, "set");
        const reader = frontMatterFileReader("docs/foo.md");
        const docs = await reader({ cache });
        expect(docs[0].outline).toEqual(generatedOutline);
        expect(set).toHaveBeenCalledExactlyOnceWith(
            "fs:docs/foo.md",
            "outline",
            generatedOutline,
            expect.any(Number),
        );
    });

    it("should use outline from the cache", async () => {
        expect.assertions(2);
        const cache: Cache = new NullCache();
        const get = vi.spyOn(cache, "get").mockResolvedValue(cachedOutline);
        const reader = frontMatterFileReader("docs/foo.md");
        const docs = await reader({ cache });
        expect(docs[0].outline).toEqual(cachedOutline);
        expect(get).toHaveBeenCalledExactlyOnceWith(
            "fs:docs/foo.md",
            "outline",
            { deep: true },
        );
    });
});
