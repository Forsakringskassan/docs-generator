import path from "node:path";
import { describe, expect, it } from "vitest";
import { type ExampleOptions } from "./example-options";
import { generateExample } from "./generate-example";

const fixturePath = path.join(__dirname, "__fixtures__");

function createOptions(
    page: string,
    occurrences: Map<string, number>,
): ExampleOptions {
    return {
        source: "MyExample.vue",
        language: "import",
        filename: "docs/components/foo.md",
        parent: "docs/components/foo.md",
        page,
        occurrences,
        setupPath: null,
        exampleFolders: [],
        tags: [],
        fileMatcher(filename) {
            return path.join(fixturePath, filename);
        },
    };
}

function getId(output: string | null): string | undefined {
    return output?.match(/-([0-9a-f]{6})\.js$/)?.[1];
}

describe("vue example id", () => {
    it("should give different ids to the same example twice on one page", () => {
        expect.assertions(3);
        const occurrences = new Map<string, number>();
        const a = generateExample(
            createOptions("components/foo.html", occurrences),
        );
        const b = generateExample(
            createOptions("components/foo.html", occurrences),
        );
        expect(a.output).not.toBe(b.output);
        expect(a.markup).toContain(`id="example-${String(getId(a.output))}"`);
        expect(b.markup).toContain(`id="example-${String(getId(b.output))}"`);
    });

    it("should not depend on which page was rendered first", () => {
        expect.assertions(2);
        const fooFirst = generateExample(
            createOptions("components/foo.html", new Map()),
        );
        const barFirst = generateExample(
            createOptions("other/bar.html", new Map()),
        );
        const barSecond = generateExample(
            createOptions("other/bar.html", new Map()),
        );
        const fooSecond = generateExample(
            createOptions("components/foo.html", new Map()),
        );
        expect(fooSecond.task).toEqual(fooFirst.task);
        expect(barSecond.task).toEqual(barFirst.task);
    });

    it("should not depend on other examples generated before it", () => {
        expect.assertions(1);
        const page = "components/foo.html";
        const expected = generateExample(createOptions(page, new Map()));
        const occurrences = new Map<string, number>();
        generateExample({
            ...createOptions(page, occurrences),
            source: "<template><p>other</p></template>",
            language: "vue",
        });
        const actual = generateExample(createOptions(page, occurrences));
        expect(actual.task).toEqual(expected.task);
    });

    it("should not share filenames between pages in the same folder", () => {
        expect.assertions(2);
        /* the standalone html contains the page title so two pages must not
         * write the same file even when the compiled example is identical */
        const foo = generateExample(
            createOptions("components/foo.html", new Map()),
        );
        const bar = generateExample(
            createOptions("components/bar.html", new Map()),
        );
        expect(foo.output).toMatch(/^MyExample-[0-9a-f]{6}\.js$/);
        expect(bar.output).not.toBe(foo.output);
    });
});
