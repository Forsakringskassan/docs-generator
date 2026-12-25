import dedent from "dedent";
import { describe, expect, it } from "vitest";
import { type DocumentPage } from "../document";
import { exampleDependenciesKey } from "../examples/example-dependencies-state";
import { createMockDocument } from "../utils";
import { manifestPageFromDocument } from "./manifest-page-from-document";

const context = {
    exampleFileMatcher(filename: string): string {
        return filename;
    },
};

function createDocument(options: {
    body: string;
    format?: DocumentPage["format"];
}): DocumentPage & { fileInfo: { outputName: string } } {
    const { body, format = "markdown" } = options;
    const doc = createMockDocument("page", "docs/foo/page.md", {
        body,
        format,
    });
    return { ...doc, fileInfo: { ...doc.fileInfo, outputName: "page.html" } };
}

describe("manifestPageFromDocument()", () => {
    it("should list images as resources relative to project root", () => {
        expect.assertions(1);
        const body = dedent`
            ![first](./cat.jpg)
            ![second](../images/dog.png)
        `;
        const doc = createDocument({ body });
        const page = manifestPageFromDocument(context, doc);
        expect(page.resources).toEqual([
            { src: "docs/foo/cat.jpg" },
            { src: "docs/images/dog.png" },
        ]);
    });

    it("should only list each resource once", () => {
        expect.assertions(1);
        const body = dedent`
            ![first](./cat.jpg)
            ![again](cat.jpg)
        `;
        const doc = createDocument({ body });
        const page = manifestPageFromDocument(context, doc);
        expect(page.resources).toEqual([{ src: "docs/foo/cat.jpg" }]);
    });

    it("should list files needed by examples", () => {
        expect.assertions(1);
        const body = dedent`
            \`\`\`import
            Example.vue
            \`\`\`

            \`\`\`vue
            <template><p>inline</p></template>
            \`\`\`
        `;
        const doc = createDocument({ body });
        const dependencies = new Map([
            [
                exampleDependenciesKey("docs/foo/page.md", "Example.vue"),
                ["Example.vue", "dependency.ts"],
            ],
        ]);
        const page = manifestPageFromDocument(context, doc, dependencies);
        expect(page.examples.map((it) => it.files)).toEqual([
            ["Example.vue", "dependency.ts"],
            [],
        ]);
    });

    it("should list example file when dependencies are unknown", () => {
        expect.assertions(1);
        const body = dedent`
            \`\`\`import
            Example.vue
            \`\`\`
        `;
        const doc = createDocument({ body });
        const page = manifestPageFromDocument(context, doc);
        expect(page.examples.map((it) => it.files)).toEqual([["Example.vue"]]);
    });

    it("should not list resources for non-markdown documents", () => {
        expect.assertions(1);
        const body = dedent`
            ![cat](./cat.jpg)
        `;
        const doc = createDocument({ body, format: "html" });
        const page = manifestPageFromDocument(context, doc);
        expect(page.resources).toEqual([]);
    });
});
