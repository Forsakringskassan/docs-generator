import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Cache, NullCache } from "../../cache";
import { type ComponentAPI } from "./component-api";
import { translateAPI } from "./translate-api";
import { vueFileReader } from "./vue-file-reader";

vi.mock(import("./translate-api"));

const filePath = path.join(__dirname, "__fixtures__/CompositionDummyTs.vue");
const resource = `fs:${filePath.replaceAll("\\", "/")}`;

function createComponentAPI(propName: string): ComponentAPI {
    return {
        name: "MockComponent",
        slug: "mockcomponent",
        models: [],
        props: [
            {
                name: propName,
                description: null,
                type: "string",
                required: false,
                default: null,
                deprecated: null,
            },
        ],
        slots: [],
        events: [],
    };
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(translateAPI).mockResolvedValue(createComponentAPI("generated"));
});

describe("vueFileReader()", () => {
    it("should generate and store component api when missing from the cache", async () => {
        expect.assertions(4);
        const cache: Cache = new NullCache();
        const set = vi.spyOn(cache, "set");
        const reader = vueFileReader(filePath);
        const [api] = await reader({ cache });
        expect(translateAPI).toHaveBeenCalledExactlyOnceWith(filePath);
        expect(set).toHaveBeenCalledExactlyOnceWith(
            resource,
            "componentApi",
            createComponentAPI("generated"),
            expect.any(Number),
        );
        expect(api.name).toBe("vue:CompositionDummyTs");
        expect(api.body).toContain("generated");
    });

    it("should render component api from the cache", async () => {
        expect.assertions(4);
        const cache: Cache = new NullCache();
        const get = vi
            .spyOn(cache, "get")
            .mockResolvedValue(createComponentAPI("cached"));
        const reader = vueFileReader(filePath);
        const [api] = await reader({ cache });
        expect(get).toHaveBeenCalledExactlyOnceWith(
            resource,
            "componentApi",
            undefined,
        );
        expect(translateAPI).not.toHaveBeenCalled();
        expect(api.name).toBe("vue:CompositionDummyTs");
        expect(api.body).toContain("cached");
    });

    it("should return a partial for translations", async () => {
        expect.assertions(2);
        const cache = new NullCache();
        const reader = vueFileReader(filePath);
        const docs = await reader({ cache });
        expect(docs).toHaveLength(2);
        expect(docs.map((it) => it.kind)).toEqual(["partial", "partial"]);
    });
});
