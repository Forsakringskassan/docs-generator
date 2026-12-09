import fs from "node:fs/promises";
import path from "node:path";
import { expect, it } from "vitest";
import { NullCache } from "../cache";
import { type DocumentPage } from "../document";
import { frontMatterFileReader } from "../file-reader";
import { generateNavtree } from "./generate-navtree";
import { sortNavigationTree } from "./sort-navigation-tree";

function createDocument(
    filePath: string,
    title: string,
    doc?: Partial<DocumentPage>,
): DocumentPage {
    const parsed = path.parse(filePath);
    return {
        kind: "page",
        id: `mock:${filePath}`,
        name: path.basename(filePath),
        alias: [],
        visible: true,
        body: "",
        outline: [],
        format: "markdown",
        tags: [],
        template: "mock",
        fileInfo: {
            path: parsed.dir !== "" ? `./${parsed.dir}` : ".",
            name: parsed.name,
            fullPath: filePath,
            outputName: `${parsed.name}.html`,
        },
        ...doc,
        attributes: {
            title,
            sortorder: Infinity /* sorting is tested separately */,
            redirectFrom: [],
            search: { terms: [] },
            ...doc?.attributes,
        },
    };
}

it("should create root node", () => {
    expect.assertions(1);
    const nav = generateNavtree([]);
    expect(nav).toEqual({
        key: ".",
        title: "",
        path: "",
        sortorder: Infinity,
        visible: true,
        children: [],
    });
});

it("should merge root index.md to root node", () => {
    expect.assertions(1);
    const nav = generateNavtree([createDocument("index.md", "Frontpage")]);
    expect(nav).toEqual({
        key: ".",
        title: "Frontpage",
        path: "",
        sortorder: Infinity,
        visible: true,
        children: [],
    });
});

it("should store sort order from document", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("index.md", "Frontpage", {
            attributes: {
                sortorder: 10,
                redirectFrom: [],
                search: { terms: [] },
            },
        }),
    ]);
    expect(nav).toEqual(
        expect.objectContaining({
            title: "Frontpage",
            sortorder: 10,
        }),
    );
});

it("should use short title if present", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("index.md", "Frontpage", {
            attributes: {
                shortTitle: "Short",
                sortorder: Infinity,
                redirectFrom: [],
                search: { terms: [] },
            },
        }),
    ]);
    expect(nav).toEqual(
        expect.objectContaining({
            title: "Short",
        }),
    );
});

it("should ignore documents with visible false", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("index.md", "Frontpage"),
        createDocument("foo.md", "Foo", { visible: false }),
    ]);
    expect(nav).toEqual({
        key: ".",
        title: "Frontpage",
        path: "",
        sortorder: Infinity,
        children: [],
        visible: true,
    });
});

it("should not ignore sections with visible false", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("index.md", "Frontpage"),
        createDocument("foo/index.md", "Foo", { visible: false }),
        createDocument("foo/bar.md", "Bar"),
    ]);
    expect(nav).toEqual({
        key: ".",
        title: "Frontpage",
        path: "",
        sortorder: Infinity,
        visible: true,
        children: [
            {
                key: "./foo",
                title: "Foo",
                path: "",
                sortorder: Infinity,
                visible: false,
                children: [
                    {
                        id: "mock:foo/bar.md",
                        title: "Bar",
                        path: "./foo/bar.html",
                        sortorder: Infinity,
                        external: false,
                    },
                ],
            },
        ],
    });
});

it("should ignore redirects", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("index.md", "Frontpage"),
        createDocument("foo.md", "Foo", { format: "redirect" }),
    ]);
    expect(nav).toEqual({
        key: ".",
        title: "Frontpage",
        path: "",
        sortorder: Infinity,
        children: [],
        visible: true,
    });
});

it("should create children for each folder", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("index.md", "Frontpage"),
        createDocument("usage/index.md", "Usage guide"),
        createDocument("usage/foo.md", "Foo component"),
        createDocument("components/index.md", "Components", {
            attributes: {
                sortorder: 10,
                redirectFrom: [],
                search: { terms: [] },
            },
        }),
    ]);
    expect(nav).toEqual({
        key: ".",
        title: "Frontpage",
        path: "",
        sortorder: Infinity,
        visible: true,
        children: [
            {
                key: "./usage",
                title: "Usage guide",
                path: "./usage/",
                sortorder: Infinity,
                visible: true,
                children: [
                    {
                        id: "mock:usage/index.md",
                        title: "Usage guide",
                        path: "./usage/",
                        sortorder: Infinity,
                        external: false,
                    },
                    {
                        id: "mock:usage/foo.md",
                        title: "Foo component",
                        path: "./usage/foo.html",
                        sortorder: Infinity,
                        external: false,
                    },
                ],
            },
            {
                key: "./components",
                title: "Components",
                path: "./components/",
                sortorder: 10,
                visible: true,
                children: [
                    {
                        id: "mock:components/index.md",
                        path: "./components/",
                        title: "Components",
                        sortorder: 10,
                        external: false,
                    },
                ],
            },
        ],
    });
});

it("should create children for each folder (inverse order)", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("components/index.md", "Components"),
        createDocument("usage/foo.md", "Foo component"),
        createDocument("usage/index.md", "Usage guide", {
            attributes: {
                sortorder: 20,
                redirectFrom: [],
                search: { terms: [] },
            },
        }),
        createDocument("index.md", "Frontpage", {
            attributes: {
                sortorder: 10,
                redirectFrom: [],
                search: { terms: [] },
            },
        }),
    ]);
    expect(nav).toEqual({
        key: ".",
        title: "Frontpage",
        path: "",
        sortorder: 10,
        visible: true,
        children: [
            {
                key: "./components",
                title: "Components",
                path: "./components/",
                sortorder: Infinity,
                visible: true,
                children: [
                    {
                        id: "mock:components/index.md",
                        path: "./components/",
                        title: "Components",
                        sortorder: Infinity,
                        external: false,
                    },
                ],
            },
            {
                key: "./usage",
                title: "Usage guide",
                path: "./usage/",
                sortorder: 20,
                visible: true,
                children: [
                    {
                        id: "mock:usage/index.md",
                        title: "Usage guide",
                        path: "./usage/",
                        sortorder: 20,
                        external: false,
                    },
                    {
                        id: "mock:usage/foo.md",
                        title: "Foo component",
                        path: "./usage/foo.html",
                        sortorder: Infinity,
                        external: false,
                    },
                ],
            },
        ],
    });
});

it("should create children for subpages", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("index.md", "Frontpage"),
        createDocument("a/index.md", "A"),
        createDocument("a/foo.md", "A > Foo"),
        createDocument("a/bar.md", "A > Bar"),
        createDocument("b/index.md", "B"),
        createDocument("b/foo.md", "B > Foo"),
        createDocument("b/bar.md", "B > Bar"),
        createDocument("b/c/index.md", "B > C"),
        createDocument("b/c/foo.md", "B > C > Foo"),
        createDocument("b/c/bar.md", "B > C > Bar"),
    ]);
    expect(nav).toEqual({
        key: ".",
        title: "Frontpage",
        path: "",
        sortorder: Infinity,
        visible: true,
        children: [
            {
                key: "./a",
                title: "A",
                path: "./a/",
                sortorder: Infinity,
                visible: true,
                children: [
                    {
                        id: "mock:a/index.md",
                        path: "./a/",
                        sortorder: Infinity,
                        title: "A",
                        external: false,
                    },
                    {
                        id: "mock:a/foo.md",
                        path: "./a/foo.html",
                        sortorder: Infinity,
                        title: "A > Foo",
                        external: false,
                    },
                    {
                        id: "mock:a/bar.md",
                        path: "./a/bar.html",
                        sortorder: Infinity,
                        title: "A > Bar",
                        external: false,
                    },
                ],
            },
            {
                key: "./b",
                title: "B",
                path: "./b/",
                sortorder: Infinity,
                visible: true,
                children: [
                    {
                        id: "mock:b/index.md",
                        path: "./b/",
                        sortorder: Infinity,
                        title: "B",
                        external: false,
                    },
                    {
                        id: "mock:b/foo.md",
                        path: "./b/foo.html",
                        sortorder: Infinity,
                        title: "B > Foo",
                        external: false,
                    },
                    {
                        id: "mock:b/bar.md",
                        path: "./b/bar.html",
                        sortorder: Infinity,
                        title: "B > Bar",
                        external: false,
                    },
                    {
                        key: "./b/c",
                        title: "B > C",
                        path: "./b/c/",
                        sortorder: Infinity,
                        visible: true,
                        children: [
                            {
                                id: "mock:b/c/index.md",
                                path: "./b/c/",
                                sortorder: Infinity,
                                title: "B > C",
                                external: false,
                            },
                            {
                                id: "mock:b/c/foo.md",
                                path: "./b/c/foo.html",
                                sortorder: Infinity,
                                title: "B > C > Foo",
                                external: false,
                            },
                            {
                                id: "mock:b/c/bar.md",
                                path: "./b/c/bar.html",
                                sortorder: Infinity,
                                title: "B > C > Bar",
                                external: false,
                            },
                        ],
                    },
                ],
            },
        ],
    });
});

it("should read title and sortorder from hidden index.md", () => {
    expect.assertions(1);
    const nav = generateNavtree([
        createDocument("usage/index.md", "Usage guide", {
            visible: false,
            attributes: {
                sortorder: 10,
                redirectFrom: [],
                search: { terms: [] },
            },
        }),
        createDocument("usage/foo.md", "Foo component"),
    ]);
    expect(nav).toEqual({
        key: ".",
        title: ".",
        path: "",
        sortorder: Infinity,
        visible: true,
        children: [
            {
                key: "./usage",
                title: "Usage guide",
                path: "",
                sortorder: 10,
                visible: false,
                children: [
                    {
                        id: "mock:usage/foo.md",
                        title: "Foo component",
                        path: "./usage/foo.html",
                        sortorder: Infinity,
                        external: false,
                    },
                ],
            },
        ],
    });
});

async function* getDocsFromGlob(
    pattern: string,
    basePath: string,
): AsyncGenerator<DocumentPage> {
    const cwd = process.cwd();
    const iterator = fs.glob(pattern, {
        exclude: ["./docs/node_modules/**", "./docs/examples/**"],
        withFileTypes: true,
        cwd,
    });
    for await (const dirent of iterator) {
        if (!dirent.isFile()) {
            continue;
        }
        const filePath = path.join(dirent.parentPath, dirent.name);
        const relativePath = path.relative(cwd, filePath);
        const reader = frontMatterFileReader(relativePath, basePath);
        const documents = await reader({ cache: new NullCache() });
        for (const doc of documents) {
            yield doc;
        }
    }
}

it("smoketest", async () => {
    expect.assertions(1);
    const docs = await Array.fromAsync(
        getDocsFromGlob("./docs/**/*.md", "./docs"),
    );
    const nav = generateNavtree(docs);
    sortNavigationTree(nav); // to prevent flakyness
    expect(nav).toMatchSnapshot();
});
