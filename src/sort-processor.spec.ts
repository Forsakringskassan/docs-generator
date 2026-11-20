import { describe, expect, it } from "vitest";
import { type SortableProcessor, sortProcessors } from "./sort-processors";

function p(
    name: string,
    deps?: Partial<Omit<SortableProcessor, "name">>,
): SortableProcessor {
    return {
        name,
        before: [],
        after: [],
        ...deps,
    };
}

function getNames(processors: readonly SortableProcessor[]): string[] {
    return processors.map((proc) => proc.name);
}

describe("sortProcessors", () => {
    it("should preserve original order when there are no dependencies", () => {
        expect.assertions(1);
        const processors = [p("a"), p("b"), p("c")];

        const result = sortProcessors(processors);
        expect(getNames(result)).toEqual(["a", "b", "c"]);
    });

    it("should sort processors using before", () => {
        expect.assertions(1);
        const processors = [p("foo"), p("beforeFoo", { before: ["foo"] })];

        const result = sortProcessors(processors);
        expect(getNames(result)).toEqual(["beforeFoo", "foo"]);
    });

    it("should sort processors using after", () => {
        expect.assertions(1);
        const processors = [p("afterFoo", { after: ["foo"] }), p("foo")];

        const result = sortProcessors(processors);
        expect(getNames(result)).toEqual(["foo", "afterFoo"]);
    });

    it("should sort processors with chained dependencies", () => {
        expect.assertions(1);
        const processors = [
            p("c", { after: ["b"] }),
            p("b", { after: ["a"] }),
            p("a"),
        ];

        const result = sortProcessors(processors);
        expect(getNames(result)).toEqual(["a", "b", "c"]);
    });

    it("should order processors relative to virtual stages", () => {
        expect.assertions(1);
        const processors = [
            p("afterRender", { after: ["render"] }),
            p("beforeDocs", { before: ["generate-docs"] }),
            p("betweenDocsAndNav", {
                after: ["generate-docs"],
                before: ["generate-nav"],
            }),
            p("afterAssets", { after: ["assets"] }),
        ];

        const result = sortProcessors(processors);
        expect(getNames(result)).toEqual([
            "beforeDocs",
            "betweenDocsAndNav",
            "afterAssets",
            "afterRender",
        ]);
    });

    it("should ignore disabled processors", () => {
        expect.assertions(1);
        const processors = [
            p("a"),
            p("disabled", { enabled: false, before: ["a"] }),
            p("b", { after: ["a"] }),
        ];

        const result = sortProcessors(processors);
        expect(getNames(result)).toEqual(["a", "b"]);
    });

    it("should ignore unknown processor names in before and after", () => {
        expect.assertions(1);
        const processors = [
            p("a", { before: ["unknown-processor"] }),
            p("b", { after: ["another-unknown", "a"] }),
        ];

        const result = sortProcessors(processors);
        expect(getNames(result)).toEqual(["a", "b"]);
    });

    it("should only run processors for specified stages", () => {
        expect.assertions(1);
        const processors = [
            p("docs", { after: ["generate-docs"] }),
            p("nav", { after: ["generate-nav"] }),
            p("render", { after: ["render"] }),
        ];

        const result = sortProcessors(processors, {
            stages: ["generate-docs", "render"],
        });
        expect(getNames(result)).toEqual(["docs", "render"]);
    });

    it("should exclude processors running before an omitted stage", () => {
        expect.assertions(1);
        const processors = [
            p("beforeNav", { before: ["generate-nav"] }),
            p("afterDocs", { after: ["generate-docs"] }),
        ];

        const result = sortProcessors(processors, {
            stages: ["generate-docs"],
        });
        expect(getNames(result)).toEqual(["afterDocs"]);
    });

    it("should throw an error when circular dependencies exist", () => {
        expect.assertions(1);
        const processors = [p("a", { after: ["b"] }), p("b", { after: ["a"] })];

        expect(() => sortProcessors(processors)).toThrow(
            "Circular dependency detected among processors: a, b",
        );
    });
});
