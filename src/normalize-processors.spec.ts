import { describe, expect, it } from "vitest";
import { normalizeProcessors } from "./normalize-processors";
import { type Processor } from "./processor";

function createProcessor(
    overrides: Partial<
        Pick<Processor, "name" | "before" | "after" | "stage">
    > & { name: string },
): Processor {
    return {
        ...overrides,
    };
}

describe("normalizeProcessors", () => {
    it("should default before and after to empty arrays when omitted", () => {
        expect.assertions(1);
        const processors = [createProcessor({ name: "foo" })];

        const result = normalizeProcessors(processors);
        expect(result).toEqual([
            expect.objectContaining({
                name: "foo",
                before: [],
                after: [],
            }),
        ]);
    });

    it("should convert single string dependencies to arrays", () => {
        expect.assertions(1);
        const processors = [
            createProcessor({
                name: "a",
                before: "foo",
                after: "bar",
            }),
        ];

        const result = normalizeProcessors(processors);
        expect(result).toEqual([
            expect.objectContaining({
                name: "a",
                before: ["foo"],
                after: ["bar"],
            }),
        ]);
    });

    it("should preserve array dependencies", () => {
        expect.assertions(1);
        const processors = [
            createProcessor({
                name: "a",
                before: ["foo", "bar"],
                after: ["baz"],
            }),
        ];

        const result = normalizeProcessors(processors);
        expect(result).toEqual([
            expect.objectContaining({
                name: "a",
                before: ["foo", "bar"],
                after: ["baz"],
            }),
        ]);
    });

    it("should migrate deprecated stage property into after", () => {
        expect.assertions(1);
        /* eslint-disable @typescript-eslint/no-deprecated -- testing backwards compatibility for stage */
        const processors = [
            createProcessor({
                name: "foo",
                stage: "generate-docs",
            }),
        ];
        /* eslint-enable @typescript-eslint/no-deprecated */

        const result = normalizeProcessors(processors);
        expect(result).toEqual([
            expect.objectContaining({
                name: "foo",
                before: [],
                after: ["generate-docs"],
            }),
        ]);
    });

    it("should not duplicate stage if already present in after", () => {
        expect.assertions(1);
        /* eslint-disable @typescript-eslint/no-deprecated -- testing backwards compatibility for stage */
        const processors = [
            createProcessor({
                name: "foo",
                stage: "generate-docs",
                after: ["generate-docs", "bar"],
            }),
        ];
        /* eslint-enable @typescript-eslint/no-deprecated */

        const result = normalizeProcessors(processors);
        expect(result).toEqual([
            expect.objectContaining({
                name: "foo",
                after: ["generate-docs", "bar"],
            }),
        ]);
    });
});
