import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveRelative } from "./resolve-relative";

const fixtures = path.resolve(
    import.meta.dirname,
    "../../../tests/extract-md/src",
);

function importer(filename: string): string {
    return path.join(fixtures, filename);
}

describe("resolveRelative()", () => {
    it("should resolve relative import without extension", () => {
        expect.assertions(1);
        const from = importer("typescript/ImportTypescriptExample.vue");
        expect(resolveRelative("./greeting", from)).toBe(
            path.join(fixtures, "typescript/greeting.ts"),
        );
    });

    it("should resolve import with explicit extension", () => {
        expect.assertions(1);
        const from = importer("vue/ImportVueExample.vue");
        expect(resolveRelative("./PlainCard.vue", from)).toBe(
            path.join(fixtures, "vue/PlainCard.vue"),
        );
    });

    it("should resolve .js extension to .ts file", () => {
        expect.assertions(1);
        const from = importer("js-extension/ImportJsExtensionExample.vue");
        expect(resolveRelative("./js-extension.js", from)).toBe(
            path.join(fixtures, "js-extension/js-extension.ts"),
        );
    });

    it("should return null for packages", () => {
        expect.assertions(1);
        const from = importer("vue/ImportVueExample.vue");
        expect(resolveRelative("vue", from)).toBeNull();
    });

    it("should return null for missing files", () => {
        expect.assertions(1);
        const from = importer("vue/ImportVueExample.vue");
        expect(resolveRelative("./missing", from)).toBeNull();
    });
});
