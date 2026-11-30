import { describe, expect, it, vi } from "vitest";
import { type LinkResolver } from "../../link-resolver";
import { createMockDocument } from "../../utils";
import { processInlineTags } from "../process-inline-tags";
import { type SoftErrorType } from "../soft-error";
import { linkTag } from "./link";

expect.addSnapshotSerializer({
    test() {
        return true;
    },
    serialize(value: string) {
        return value;
    },
});

const rethrow = (err: SoftErrorType): never => {
    throw err;
};
const tags = [linkTag([])];
const doc = createMockDocument("index", "./components/index.html", {
    outline: [
        {
            title: "Heading",
            rank: 2,
            anchor: "heading",
            subheadings: [],
        },
    ],
});
const docs = [
    doc,

    /* path related documents */
    createMockDocument("foo", "./components/foo.html", {
        outline: [
            {
                title: "Heading",
                rank: 2,
                anchor: "heading",
                subheadings: [
                    {
                        title: "Subheading",
                        rank: 3,
                        anchor: "subheading",
                        subheadings: [],
                    },
                ],
            },
        ],
    }),
    createMockDocument("bar", "./other/bar.html"),
    createMockDocument("baz", "./other/index.html"),

    /* title related documents */
    createMockDocument("with-title", "./components/with-title.html", {
        attributes: {
            title: "Document with title",
            sortorder: Infinity,
            redirectFrom: [],
            search: { terms: [] },
        },
    }),
    createMockDocument("with-name", "./components/with-name.html"),
    createMockDocument("with-components", "./components/f-components.html", {
        alias: ["FFirst", "FSecond"],
        attributes: {
            component: [{ name: "FFirst" }, { name: "FSecond" }],
            sortorder: Infinity,
            redirectFrom: [],
            search: { terms: [] },
        },
    }),
];

it("should replace inline tag with processed content", () => {
    expect.assertions(1);
    const text = "{@link foo}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`<a href="./foo.html">foo</a>`);
});

it("should create relative links", () => {
    expect.assertions(1);
    const text = "{@link bar}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`<a href="../other/bar.html">bar</a>`);
});

it("should strip index.html and link directly to folder", () => {
    expect.assertions(1);
    const text = "{@link baz}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`<a href="../other">baz</a>`);
});

it("should handle linking to index.html in its own folder", () => {
    expect.assertions(1);
    const text = "{@link index}";
    const foo = docs[1]; // any document that is not the index page
    const result = processInlineTags(tags, foo, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`<a href="./">index</a>`);
});

it("should use document title as link title", () => {
    expect.assertions(1);
    const text = "{@link with-title}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="./with-title.html">Document with title</a>`,
    );
});

it("should use document name as link title", () => {
    expect.assertions(1);
    const text = "{@link with-name}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="./with-name.html">with-name</a>`,
    );
});

it("should use matching component as link title", () => {
    expect.assertions(1);
    const text = "{@link FFirst}\n{@link FSecond}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`
        <a href="./f-components.html"><code>FFirst</code></a>
        <a href="./f-components.html"><code>FSecond</code></a>
    `);
});

it("should use explicit title when given", () => {
    expect.assertions(1);
    const text = "{@link with-title My awesome title}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="./with-title.html">My awesome title</a>`,
    );
});

it("should trim pipe from explicit title (tsdoc compatibility)", () => {
    expect.assertions(1);
    const text = [
        "{@link with-title | My awesome title}",
        "{@link with-title   |   My awesome title}",
    ].join("\n");
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`
        <a href="./with-title.html">My awesome title</a>
        <a href="./with-title.html">My awesome title</a>
    `);
});

it("should handle linking to heading", () => {
    expect.assertions(1);
    const text = "{@link foo#heading}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="./foo.html#heading">foo</a>`,
    );
});

it("should handle linking to nested heading", () => {
    expect.assertions(1);
    const text = "{@link foo#subheading}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="./foo.html#subheading">foo</a>`,
    );
});

it("should handle hash and title", () => {
    expect.assertions(1);
    const text = "{@link foo#heading Heading at foo}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="./foo.html#heading">Heading at foo</a>`,
    );
});

it("should handle linking to self anchor", () => {
    expect.assertions(1);
    const text = "{@link #heading}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`<a href="#heading">index</a>`);
});

it("should handle linking to self anchor with explicit title", () => {
    expect.assertions(1);
    const text = "{@link #heading Title}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(`<a href="#heading">Title</a>`);
});

it("should handle absolute url (http)", () => {
    expect.assertions(1);
    /* eslint-disable-next-line unicorn/prefer-https -- intentional for test */
    const text = "{@link http://example.net foo}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        /* eslint-disable-next-line unicorn/prefer-https -- intentional for test */
        `<a href="http://example.net">foo</a>`,
    );
});

it("should handle absolute url (https)", () => {
    expect.assertions(1);
    const text = "{@link https://example.net foo}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="https://example.net">foo</a>`,
    );
});

it("should handle absolute url with hash", () => {
    expect.assertions(1);
    const text = "{@link https://example.net/foo#bar baz}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="https://example.net/foo#bar">baz</a>`,
    );
});

it("should handle absolute url without title", () => {
    expect.assertions(1);
    const text = "{@link https://example.net}";
    const result = processInlineTags(tags, doc, docs, text, rethrow);
    expect(result).toMatchInlineSnapshot(
        `<a href="https://example.net">https://example.net</a>`,
    );
});

it("should throw error if target is omitted", () => {
    expect.assertions(1);
    const text = "{@link}";
    expect(() => processInlineTags(tags, doc, docs, text, rethrow)).toThrow(
        "Failed to parse link",
    );
});

it("should throw error if linking to non-existing document", () => {
    expect.assertions(1);
    const text = "{@link missing}";
    expect(() => processInlineTags(tags, doc, docs, text, rethrow)).toThrow(
        'Failed to find linked document "missing"',
    );
});

it("should throw error if linking to non-existing heading", () => {
    expect.assertions(1);
    const text = "{@link foo#missing}";
    expect(() => processInlineTags(tags, doc, docs, text, rethrow)).toThrow(
        'Failed to find linked heading "missing"',
    );
});

it("should throw error if linking to non-existing heading in own document", () => {
    expect.assertions(1);
    const text = "{@link #missing}";
    expect(() => processInlineTags(tags, doc, docs, text, rethrow)).toThrow(
        'Failed to find linked heading "missing"',
    );
});

describe("with link resolver", () => {
    it("should call each link resolver", () => {
        expect.assertions(3);
        const linkResolver1 = vi.fn();
        const linkResolver2 = vi.fn();
        const linkResolver3 = vi.fn();
        const tags = [linkTag([linkResolver1, linkResolver2, linkResolver3])];
        const text = "{@link foo#heading lorem ipsum}";
        processInlineTags(tags, doc, docs, text, rethrow);
        expect(linkResolver1).toHaveBeenCalledWith({
            key: "foo",
            hash: "#heading",
            title: "lorem ipsum",
            doc: expect.anything(),
        });
        expect(linkResolver2).toHaveBeenCalledWith({
            key: "foo",
            hash: "#heading",
            title: "lorem ipsum",
            doc: expect.anything(),
        });
        expect(linkResolver3).toHaveBeenCalledWith({
            key: "foo",
            hash: "#heading",
            title: "lorem ipsum",
            doc: expect.anything(),
        });
    });

    it("should stop processing once a resolver returns a result", () => {
        expect.assertions(3);
        const linkResolver1 = vi.fn();
        const linkResolver2 = vi.fn(() => ({ href: "", title: "" }));
        const linkResolver3 = vi.fn();
        const tags = [linkTag([linkResolver1, linkResolver2, linkResolver3])];
        const text = "{@link foo#bar lorem ipsum}";
        processInlineTags(tags, doc, docs, text, rethrow);
        expect(linkResolver1).toHaveBeenCalled();
        expect(linkResolver2).toHaveBeenCalled();
        expect(linkResolver3).not.toHaveBeenCalled();
    });

    it("should pass in trimmed title (tsdoc compatibility)", () => {
        expect.assertions(1);
        const linkResolver = vi.fn();
        const tags = [linkTag([linkResolver])];
        const text = "{@link foo | lorem ipsum}";
        processInlineTags(tags, doc, docs, text, rethrow);
        expect(linkResolver).toHaveBeenCalledWith({
            key: "foo",
            hash: null,
            title: "lorem ipsum",
            doc: expect.anything(),
        });
    });

    it("should render result from link resolver", () => {
        expect.assertions(1);
        const linkResolver = vi.fn((): ReturnType<LinkResolver> => {
            return {
                href: "https://example.net/foo",
                title: "bar",
            };
        });
        const tags = [linkTag([linkResolver])];
        const text = "{@link foo#bar lorem ipsum}";
        const result = processInlineTags(tags, doc, docs, text, rethrow);
        expect(result).toMatchInlineSnapshot(
            `<a href="https://example.net/foo">bar</a>`,
        );
    });

    it("should set rel attibute", () => {
        expect.assertions(1);
        const linkResolver = vi.fn((): ReturnType<LinkResolver> => {
            return {
                href: "https://example.net/foo",
                title: "bar",
                rel: "external",
            };
        });
        const tags = [linkTag([linkResolver])];
        const text = "{@link foo#bar lorem ipsum}";
        const result = processInlineTags(tags, doc, docs, text, rethrow);
        expect(result).toMatchInlineSnapshot(
            `<a href="https://example.net/foo" rel="external">bar</a>`,
        );
    });

    it("should handle when no document exists", () => {
        expect.assertions(1);
        const linkResolver = vi.fn((): ReturnType<LinkResolver> => {
            return {
                href: "https://example.net/foo",
                title: "bar",
            };
        });
        const tags = [linkTag([linkResolver])];
        const text = "{@link missing lorem ipsum}";
        const result = processInlineTags(tags, doc, docs, text, rethrow);
        expect(result).toMatchInlineSnapshot(
            `<a href="https://example.net/foo">bar</a>`,
        );
    });

    it("should throw error when no resolver resolved a missing document", () => {
        expect.assertions(1);
        const linkResolver = vi.fn();
        const tags = [linkTag([linkResolver])];
        const text = "{@link missing}";
        expect(() => processInlineTags(tags, doc, docs, text, rethrow)).toThrow(
            'Failed to find linked document "missing"',
        );
    });
});
