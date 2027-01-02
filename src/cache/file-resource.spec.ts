import { describe, expect, it } from "vitest";
import { fileResource } from "./file-resource";

describe("fileResource()", () => {
    it("should prefix file path", () => {
        expect.assertions(1);
        expect(fileResource("docs/foo.md")).toBe("fs:docs/foo.md");
    });

    it("should normalize file path", () => {
        expect.assertions(2);
        expect(fileResource("./docs/foo.md")).toBe("fs:docs/foo.md");
        expect(fileResource("docs/bar/../foo.md")).toBe("fs:docs/foo.md");
    });

    it("should use forward slashes", () => {
        expect.assertions(1);
        expect(fileResource(String.raw`docs\foo.md`)).toBe("fs:docs/foo.md");
    });
});
