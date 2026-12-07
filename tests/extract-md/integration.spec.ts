import fs from "node:fs/promises";
import path from "node:path";
import { expect, expectTypeOf, it } from "vitest";
import { metadata } from "./dist/index.mjs";

expect.addSnapshotSerializer({
    test(value) {
        return typeof value === "string";
    },
    serialize: String,
});

async function readFile(filename: string): Promise<string> {
    const filePath = path.join(import.meta.dirname, "dist", filename);
    return await fs.readFile(filePath, "utf8");
}

async function readJsonFile<T>(filename: string): Promise<T> {
    const content = await readFile(filename);
    return JSON.parse(content) as T;
}

async function generateTree(rootPath: string): Promise<string> {
    const lines: string[] = [];

    async function walk(
        currentPath: string,
        prefix: string,
        isLast: boolean,
    ): Promise<void> {
        const name = path.basename(currentPath);
        const connector = isLast ? "└── " : "├── ";

        if (name) {
            const line = prefix === "" ? "(root)" : prefix + connector + name;
            lines.push(line);
        }

        const stats = await fs.stat(currentPath);
        if (!stats.isDirectory()) {
            return;
        }

        const entries = await fs.readdir(currentPath);
        const sortedEntries = entries.toSorted((a, b) => a.localeCompare(b));

        const extension = isLast ? " ".repeat(4) : "│   ";
        const newPrefix = name ? prefix + extension : "";

        for (let i = 0; i < sortedEntries.length; i++) {
            const entryPath = path.join(currentPath, sortedEntries[i]!);
            const isLastEntry = i === sortedEntries.length - 1;
            await walk(entryPath, newPrefix, isLastEntry);
        }
    }

    await walk(rootPath, "", true);
    return lines.join("\n");
}

it("should generate files", async () => {
    expect.assertions(1);
    const tree = await generateTree(path.join(import.meta.dirname, "dist"));
    expect(tree).toMatchInlineSnapshot(`
      (root)
          ├── files
          │   ├── docs
          │   │   ├── cat.jpg
          │   │   ├── foo
          │   │   │   └── index.md
          │   │   ├── index.md
          │   │   ├── with-dependencies.md
          │   │   ├── with-example.md
          │   │   ├── with-image.md
          │   │   └── with-partial.md
          │   └── src
          │       ├── AwesomeExample.vue
          │       ├── css
          │       │   ├── example.css
          │       │   └── ImportCssExample.vue
          │       ├── dynamic
          │       │   ├── ImportDynamicExample.vue
          │       │   └── lazy.ts
          │       ├── js-extension
          │       │   ├── ImportJsExtensionExample.vue
          │       │   └── js-extension.ts
          │       ├── json
          │       │   ├── data.json
          │       │   └── ImportJsonExample.vue
          │       ├── options-api
          │       │   ├── capitalize.ts
          │       │   └── ImportOptionsApiExample.vue
          │       ├── reexport
          │       │   ├── greeting.ts
          │       │   ├── ImportReexportExample.vue
          │       │   └── reexport.ts
          │       ├── reexport-star
          │       │   ├── ImportReexportStarExample.vue
          │       │   ├── math.ts
          │       │   └── reexport-star.ts
          │       ├── reexport-transitive
          │       │   ├── capitalize.ts
          │       │   ├── format-name.ts
          │       │   ├── ImportReexportTransitiveExample.vue
          │       │   └── reexport-transitive.ts
          │       ├── side-effect
          │       │   ├── ImportSideEffectExample.vue
          │       │   └── side-effect.ts
          │       ├── transitive
          │       │   ├── capitalize.ts
          │       │   ├── format-name.ts
          │       │   └── ImportTransitiveExample.vue
          │       ├── transitive-type-only
          │       │   ├── employee.ts
          │       │   ├── ImportTransitiveTypeOnlyExample.vue
          │       │   └── person.ts
          │       ├── type-only
          │       │   ├── ImportTypeOnlyExample.vue
          │       │   └── person.ts
          │       ├── typescript
          │       │   ├── greeting.ts
          │       │   └── ImportTypescriptExample.vue
          │       ├── vue
          │       │   ├── ImportVueExample.vue
          │       │   └── PlainCard.vue
          │       ├── vue-transitive
          │       │   ├── ImportVueTransitiveExample.vue
          │       │   ├── shout.ts
          │       │   └── ShoutCard.vue
          │       ├── vue-type-only
          │       │   ├── ImportVueTypeOnlyExample.vue
          │       │   ├── item.ts
          │       │   └── ItemList.vue
          │       └── vue-typed-props
          │           ├── card-props.ts
          │           ├── ImportVueTypedPropsExample.vue
          │           └── TypedPropsCard.vue
          ├── index.d.mts
          ├── index.mjs
          ├── links.json
          └── partials.json
    `);
});

it("should copy images referenced by markdown documents", async () => {
    expect.assertions(1);
    const filePath = path.join(import.meta.dirname, "dist/files/docs/cat.jpg");
    await expect(fs.access(filePath)).resolves.toBeUndefined();
});

it("should generate links.json", async () => {
    expect.assertions(1);
    const parsed = await readJsonFile<object>("links.json");
    expect(Object.keys(parsed).length).toBeGreaterThan(0);
});

it("should export metadata using the augmented interface", () => {
    expect.assertions(1);
    expect(metadata).toEqual({ revision: "foobar" });
    expectTypeOf(metadata?.revision).toEqualTypeOf<string | undefined>();
});

it("should generate partials.json", async () => {
    expect.assertions(1);
    const parsed = await readJsonFile<unknown[]>("partials.json");
    expect(parsed.length).toBeGreaterThan(0);
});

it("should generate a matching partial in markdown and partials.json", async () => {
    expect.assertions(2);
    const markdown = await readFile("files/docs/with-partial.md");
    const partials = await readJsonFile<Array<{ id: string }>>("partials.json");
    const references = Array.from(
        markdown.matchAll(/^partial:.*$/gm),
        (m) => m[0],
    );
    expect(references).toHaveLength(1);
    const item = partials.find((it) => it.id === references[0]);
    expect(item).toEqual({
        body: expect.any(String),
        format: "html",
        id: references[0],
    });
});

/**
 * Each case is a separate folder in `src` containing an example and all files
 * it (transitively) depends on. All files must be copied to the output folder,
 * including type-only imports, so the extracted examples can be compiled and
 * type-checked by the consumer.
 */
it.each([
    {
        description: "a regular typescript file",
        folder: "typescript",
        files: ["ImportTypescriptExample.vue", "greeting.ts"],
    },
    {
        description: "a typescript file with a transitive dependency",
        folder: "transitive",
        files: [
            "ImportTransitiveExample.vue",
            "format-name.ts",
            "capitalize.ts",
        ],
    },
    {
        description: "a type-only file",
        folder: "type-only",
        files: ["ImportTypeOnlyExample.vue", "person.ts"],
    },
    {
        description: "a transitive type-only file",
        folder: "transitive-type-only",
        files: [
            "ImportTransitiveTypeOnlyExample.vue",
            "employee.ts",
            "person.ts",
        ],
    },
    {
        description: "a re-exported symbol",
        folder: "reexport",
        files: ["ImportReexportExample.vue", "reexport.ts", "greeting.ts"],
    },
    {
        description: "a re-exported transitive symbol",
        folder: "reexport-transitive",
        files: [
            "ImportReexportTransitiveExample.vue",
            "reexport-transitive.ts",
            "format-name.ts",
            "capitalize.ts",
        ],
    },
    {
        description: "a star re-exported symbol",
        folder: "reexport-star",
        files: ["ImportReexportStarExample.vue", "reexport-star.ts", "math.ts"],
    },
    {
        description: "another vue file",
        folder: "vue",
        files: ["ImportVueExample.vue", "PlainCard.vue"],
    },
    {
        description: "another vue file with a transitive dependency",
        folder: "vue-transitive",
        files: ["ImportVueTransitiveExample.vue", "ShoutCard.vue", "shout.ts"],
    },
    {
        description: "another vue file with a type-only import",
        folder: "vue-type-only",
        files: ["ImportVueTypeOnlyExample.vue", "ItemList.vue", "item.ts"],
    },
    {
        description: "another vue file with type-only imported props",
        folder: "vue-typed-props",
        files: [
            "ImportVueTypedPropsExample.vue",
            "TypedPropsCard.vue",
            "card-props.ts",
        ],
    },
    {
        description: "a typescript file using a .js extension",
        folder: "js-extension",
        files: ["ImportJsExtensionExample.vue", "js-extension.ts"],
    },
    {
        description: "a dynamically imported file",
        folder: "dynamic",
        files: ["ImportDynamicExample.vue", "lazy.ts"],
    },
    {
        description: "a side-effect only file",
        folder: "side-effect",
        files: ["ImportSideEffectExample.vue", "side-effect.ts"],
    },
    {
        description: "a json file",
        folder: "json",
        files: ["ImportJsonExample.vue", "data.json"],
    },
    {
        description: "a css file",
        folder: "css",
        files: ["ImportCssExample.vue", "example.css"],
    },
    {
        description: "a typescript file from options api component",
        folder: "options-api",
        files: ["ImportOptionsApiExample.vue", "capitalize.ts"],
    },
])(
    "should copy example importing $description ($folder)",
    async ({ folder, files }) => {
        expect.assertions(1);
        const expected = files.map((it) => `src/${folder}/${it}`);
        const actual = await Promise.all(
            expected.map(async (it) => {
                const filePath = path.join(
                    import.meta.dirname,
                    "dist/files",
                    it,
                );
                try {
                    await fs.access(filePath);
                    return it;
                } catch {
                    return null;
                }
            }),
        );
        expect(actual).toEqual(expected);
    },
);
