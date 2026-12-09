import { describe, expect, it, vi } from "vitest";
import { type Cache, NullCache } from "../cache";
import { type NavigationSection } from "../navigation";
import {
    type RenderFingerprintOptions,
    setRenderFingerprints,
} from "./render-fingerprints";

function createNavigation(title: string): NavigationSection {
    return {
        key: ".",
        title,
        path: "",
        sortorder: Infinity,
        children: [],
        visible: true,
    };
}

function createOptions(
    options: Partial<RenderFingerprintOptions> = {},
): RenderFingerprintOptions {
    return {
        nav: {
            topnav: createNavigation("topnav"),
            sidenav: createNavigation("sidenav"),
        },
        templateFolders: [],
        templateBlocks: new Map(),
        site: { name: "mock site" },
        ...options,
    };
}

function createTimeBlock(
    time: string,
    volatile: boolean,
): RenderFingerprintOptions["templateBlocks"] {
    const renderer = { filename: "time.html", data: { time } };
    const block = { container: "footer", id: "time", renderer, volatile };
    return new Map([["footer", [block]]]);
}

/**
 * Get the fingerprints set with given options.
 */
async function getFingerprints(
    options: RenderFingerprintOptions,
): Promise<Record<string, string>> {
    const cache: Cache = new NullCache();
    const setFingerprint = vi.spyOn(cache, "setFingerprint");
    await setRenderFingerprints(cache, options);
    return Object.fromEntries(setFingerprint.mock.calls);
}

describe("setRenderFingerprints()", () => {
    it("should set fingerprint for each resource", async () => {
        expect.assertions(1);
        const fingerprints = await getFingerprints(createOptions());
        expect(Object.keys(fingerprints)).toEqual([
            "virtual:navigation",
            "virtual:site",
            "virtual:templates",
        ]);
    });

    it("should set the same fingerprints when nothing has changed", async () => {
        expect.assertions(1);
        const first = await getFingerprints(createOptions());
        const second = await getFingerprints(createOptions());
        expect(second).toEqual(first);
    });

    it("should change navigation fingerprint when navigation changes", async () => {
        expect.assertions(3);
        const first = await getFingerprints(createOptions());
        const second = await getFingerprints(
            createOptions({
                nav: {
                    topnav: createNavigation("topnav"),
                    sidenav: createNavigation("changed"),
                },
            }),
        );
        expect(second["virtual:navigation"]).not.toBe(
            first["virtual:navigation"],
        );
        expect(second["virtual:site"]).toBe(first["virtual:site"]);
        expect(second["virtual:templates"]).toBe(first["virtual:templates"]);
    });

    it("should change site fingerprint when site data changes", async () => {
        expect.assertions(2);
        const first = await getFingerprints(createOptions());
        const second = await getFingerprints(
            createOptions({ site: { name: "changed" } }),
        );
        expect(second["virtual:site"]).not.toBe(first["virtual:site"]);
        expect(second["virtual:navigation"]).toBe(first["virtual:navigation"]);
    });

    it("should change site fingerprint when a template block renders different content", async () => {
        expect.assertions(1);
        const createBlocks = (
            content: string,
        ): RenderFingerprintOptions["templateBlocks"] => {
            const renderer = { render: () => content };
            const block = { container: "footer", id: "mock", renderer };
            return new Map([["footer", [block]]]);
        };
        const first = await getFingerprints(
            createOptions({ templateBlocks: createBlocks("first") }),
        );
        const second = await getFingerprints(
            createOptions({ templateBlocks: createBlocks("second") }),
        );
        expect(second["virtual:site"]).not.toBe(first["virtual:site"]);
    });

    it("should ignore the content of a volatile template block", async () => {
        expect.assertions(1);
        const first = await getFingerprints(
            createOptions({ templateBlocks: createTimeBlock("12:00", true) }),
        );
        const second = await getFingerprints(
            createOptions({ templateBlocks: createTimeBlock("12:01", true) }),
        );
        expect(second["virtual:site"]).toBe(first["virtual:site"]);
    });

    it("should not ignore the content of a block unless volatile", async () => {
        expect.assertions(1);
        const first = await getFingerprints(
            createOptions({ templateBlocks: createTimeBlock("12:00", false) }),
        );
        const second = await getFingerprints(
            createOptions({ templateBlocks: createTimeBlock("12:01", false) }),
        );
        expect(second["virtual:site"]).not.toBe(first["virtual:site"]);
    });

    it("should change site fingerprint when a volatile template block is added", async () => {
        expect.assertions(1);
        const first = await getFingerprints(createOptions());
        const second = await getFingerprints(
            createOptions({ templateBlocks: createTimeBlock("12:00", true) }),
        );
        expect(second["virtual:site"]).not.toBe(first["virtual:site"]);
    });

    it("should always change site fingerprint when site data cannot be serialized", async () => {
        expect.assertions(1);
        const circular: Record<string, unknown> = {};
        circular.self = circular;
        vi.useFakeTimers();
        const first = await getFingerprints(createOptions({ site: circular }));
        vi.advanceTimersByTime(1000);
        const second = await getFingerprints(createOptions({ site: circular }));
        vi.useRealTimers();
        expect(second["virtual:site"]).not.toBe(first["virtual:site"]);
    });
});
