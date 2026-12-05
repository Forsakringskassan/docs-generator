import path from "node:path";
import { type Plugin, build } from "esbuild";
import { expect, it } from "vitest";
import { typeDependenciesPlugin } from "./type-dependencies-plugin";
import { virtualEntryPlugin } from "./virtual-entry-plugin";

const fixturePath = path.join(
    import.meta.dirname,
    "__fixtures__/type-dependencies",
);

/* minimal stand-in for the vue plugin, the real one is not needed to test
 * that type-only imports from `<script>` blocks are found */
const fakeVuePlugin: Plugin = {
    name: "fake-vue",
    setup(build) {
        build.onLoad({ filter: /\.vue$/ }, () => ({
            contents: "export default {}",
            loader: "js",
        }));
    },
};

async function collect(
    entryPoints: string[],
    virtualEntries: Record<string, string> = {},
): Promise<string[]> {
    const found = new Set<string>();
    await build({
        entryPoints,
        bundle: true,
        write: false,
        outdir: "out",
        format: "esm",
        logLevel: "silent",
        plugins: [
            typeDependenciesPlugin(found, virtualEntries),
            virtualEntryPlugin(virtualEntries),
            fakeVuePlugin,
        ],
    });
    return Array.from(found, (it) => path.relative(fixturePath, it)).toSorted(
        (a, b) => a.localeCompare(b),
    );
}

it("should find files from type-only imports and exports", async () => {
    expect.assertions(1);
    const found = await collect([path.join(fixturePath, "entry.ts")]);
    expect(found).toEqual([
        "a.ts",
        "b.ts",
        "c.ts",
        "nested.ts",
        "via-value.ts",
    ]);
});

it("should find files from type-only imports in vue script blocks", async () => {
    expect.assertions(1);
    const found = await collect([path.join(fixturePath, "Component.vue")]);
    expect(found).toEqual(["via-vue.ts"]);
});

it("should find files from type-only imports in virtual entries", async () => {
    expect.assertions(1);
    const sourceFile = path.join(fixturePath, "Example.vue");
    const key = `virtual:${sourceFile}:example.js`;
    const found = await collect([key], {
        [key]: `import { type B } from "./b";\nimport "./value";\n`,
    });
    expect(found).toEqual(["b.ts", "via-value.ts"]);
});
