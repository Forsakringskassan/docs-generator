import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
    type ExampleOptions,
    generateCode,
    getUniqueId,
} from "./generate-code";

const fixturePath = path.join(__dirname, "__fixtures__");

function readFixture(filename: string): ExampleOptions {
    const slug = filename
        .replace(".vue", "")
        .replaceAll(/(^|.)([A-Z])/g, (_, p1: string, p2: string) => {
            return `${p1}${p1 ? "-" : ""}${p2.toLowerCase()}`;
        });
    const fingerprint = "123456";
    const setupPath = "/path/to/setup.ts";
    const fixture = fs.readFileSync(path.join(fixturePath, filename), "utf8");
    return {
        filename,
        slug,
        fingerprint,
        setupPath,
        code: fixture,
        page: "components/index.html",
        occurrence: 1,
    };
}

it("should generate markup", () => {
    expect.assertions(1);
    const { markup } = generateCode(readFixture("MockExample.vue"));
    expect(markup).toMatchSnapshot();
});

it("should generate compiled SFC", () => {
    expect.assertions(1);
    const { sourcecode } = generateCode(readFixture("MockExample.vue"));
    expect(sourcecode).toMatchSnapshot();
});

it("should handle missing <script>", () => {
    expect.assertions(1);
    const { sourcecode } = generateCode(readFixture("NoScript.vue"));
    expect(sourcecode).toMatchSnapshot();
});

it("should handle omitted setupPath", () => {
    expect.assertions(1);
    const { sourcecode } = generateCode({
        ...readFixture("MockExample.vue"),
        setupPath: null,
    });
    expect(sourcecode).toMatchSnapshot();
});

describe("getUniqueId()", () => {
    const base = {
        slug: "mock-example",
        fingerprint: "123456",
        page: "components/index.html",
        occurrence: 1,
    };

    it("should give same id for same input regardless of previous calls", () => {
        expect.assertions(1);
        const first = getUniqueId(base);
        for (let i = 0; i < 10; i++) {
            getUniqueId({ ...base, slug: `other-${String(i)}` });
            generateCode(readFixture("MockExample.vue"));
        }
        expect(getUniqueId(base)).toBe(first);
    });

    it("should give different ids for repeated example on same page", () => {
        expect.assertions(1);
        const a = getUniqueId({ ...base, occurrence: 1 });
        const b = getUniqueId({ ...base, occurrence: 2 });
        expect(a).not.toBe(b);
    });

    it("should give different ids for same example on different pages", () => {
        expect.assertions(1);
        const a = getUniqueId({ ...base, page: "components/foo.html" });
        const b = getUniqueId({ ...base, page: "components/bar.html" });
        expect(a).not.toBe(b);
    });

    it("should give different ids when fields would concatenate equally", () => {
        expect.assertions(1);
        const a = getUniqueId({ ...base, slug: "ab", fingerprint: "c" });
        const b = getUniqueId({ ...base, slug: "a", fingerprint: "bc" });
        expect(a).not.toBe(b);
    });
});

it("should generate same code regardless of previously generated examples", () => {
    expect.assertions(2);
    const options = readFixture("MockExample.vue");
    const first = generateCode(options);
    generateCode({ ...options, occurrence: 2 });
    generateCode(readFixture("NoScript.vue"));
    const second = generateCode(options);
    expect(second.output).toBe(first.output);
    expect(second.sourcecode).toBe(first.sourcecode);
});
