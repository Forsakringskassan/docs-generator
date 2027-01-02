import { describe, expect, it } from "vitest";
import { DependencyGraph } from "./dependency-graph";

describe("getDependencies()", () => {
    it("should return direct dependencies", () => {
        expect.assertions(1);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/a.vue", "fs:docs/b.vue"]);
        expect(graph.getDependencies("fs:docs/foo.md")).toEqual([
            "fs:docs/a.vue",
            "fs:docs/b.vue",
        ]);
    });

    it("should return empty list for unknown resource", () => {
        expect.assertions(2);
        const graph = new DependencyGraph();
        expect(graph.getDependencies("fs:missing.md")).toEqual([]);
        expect(
            graph.getDependencies("fs:missing.md", { recursive: true }),
        ).toEqual([]);
    });

    it("should not include indirect dependencies by default", () => {
        expect.assertions(1);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/a.vue"]);
        graph.set("fs:docs/a.vue", ["fs:src/shared.ts"]);
        expect(graph.getDependencies("fs:docs/foo.md")).toEqual([
            "fs:docs/a.vue",
        ]);
    });

    it("should include indirect dependencies when recursive", () => {
        expect.assertions(1);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/a.vue"]);
        graph.set("fs:docs/a.vue", ["fs:src/shared.ts"]);
        graph.set("fs:src/shared.ts", ["fs:src/deep.ts"]);
        expect(
            graph.getDependencies("fs:docs/foo.md", { recursive: true }),
        ).toEqual(["fs:docs/a.vue", "fs:src/shared.ts", "fs:src/deep.ts"]);
    });

    it("should list shared dependencies once", () => {
        expect.assertions(2);
        const graph = new DependencyGraph();
        graph.set("a", ["b", "c"]);
        graph.set("b", ["d"]);
        graph.set("c", ["d"]);
        const result = graph.getDependencies("a", { recursive: true });
        expect(result).toHaveLength(3);
        expect(new Set(result)).toEqual(new Set(["b", "c", "d"]));
    });

    it("should handle circular dependencies", () => {
        expect.assertions(2);
        const graph = new DependencyGraph();
        graph.set("a", ["b"]);
        graph.set("b", ["c"]);
        graph.set("c", ["a"]);
        expect(graph.getDependencies("a", { recursive: true })).toEqual([
            "b",
            "c",
        ]);
        expect(graph.getDependents("a", { recursive: true })).toEqual([
            "c",
            "b",
        ]);
    });
});

describe("getDependents()", () => {
    it("should return resources depending on the resource", () => {
        expect.assertions(1);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/example.vue"]);
        graph.set("fs:docs/bar.md", ["fs:docs/example.vue"]);
        expect(graph.getDependents("fs:docs/example.vue")).toEqual([
            "fs:docs/foo.md",
            "fs:docs/bar.md",
        ]);
    });

    it("should return empty list for unknown resource", () => {
        expect.assertions(1);
        const graph = new DependencyGraph();
        expect(graph.getDependents("fs:missing.vue")).toEqual([]);
    });

    it("should include indirect dependents when recursive", () => {
        expect.assertions(2);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/a.vue"]);
        graph.set("fs:docs/a.vue", ["fs:src/shared.ts"]);
        expect(graph.getDependents("fs:src/shared.ts")).toEqual([
            "fs:docs/a.vue",
        ]);
        expect(
            graph.getDependents("fs:src/shared.ts", { recursive: true }),
        ).toEqual(["fs:docs/a.vue", "fs:docs/foo.md"]);
    });
});

describe("set()", () => {
    it("should replace previous dependencies", () => {
        expect.assertions(3);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/a.vue"]);
        /* eslint-disable-next-line sonarjs/no-element-overwrite -- overwriting is the behaviour under test */
        graph.set("fs:docs/foo.md", ["fs:docs/b.vue"]);
        expect(graph.getDependencies("fs:docs/foo.md")).toEqual([
            "fs:docs/b.vue",
        ]);
        expect(graph.getDependents("fs:docs/a.vue")).toEqual([]);
        expect(graph.getDependents("fs:docs/b.vue")).toEqual([
            "fs:docs/foo.md",
        ]);
    });
});

describe("delete()", () => {
    it("should remove dependencies of the resource", () => {
        expect.assertions(2);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/a.vue"]);
        graph.delete("fs:docs/foo.md");
        expect(graph.getDependencies("fs:docs/foo.md")).toEqual([]);
        expect(graph.getDependents("fs:docs/a.vue")).toEqual([]);
    });

    it("should keep other resources depending on the resource", () => {
        expect.assertions(1);
        const graph = new DependencyGraph();
        graph.set("fs:docs/foo.md", ["fs:docs/a.vue"]);
        graph.set("fs:docs/a.vue", ["fs:src/shared.ts"]);
        graph.delete("fs:docs/a.vue");
        expect(graph.getDependents("fs:docs/a.vue")).toEqual([
            "fs:docs/foo.md",
        ]);
    });
});

describe("clear()", () => {
    it("should remove everything", () => {
        expect.assertions(2);
        const graph = new DependencyGraph();
        graph.set("a", ["b"]);
        graph.set("b", ["c"]);
        graph.clear();
        expect(graph.getDependencies("a", { recursive: true })).toEqual([]);
        expect(graph.getDependents("c", { recursive: true })).toEqual([]);
    });
});
