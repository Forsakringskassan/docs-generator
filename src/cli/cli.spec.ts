import path from "node:path";
import {
    type MockInstance,
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import pkg from "../../package.json" with { type: "json" };
import { Generator } from "../generator";
import { run } from "./cli";

/* the example worker is spawned when the generator is imported but is not
 * needed by these tests, replace it with an empty worker */
vi.mock(import("../examples/worker.ts?worker&url"), () => {
    return {
        /* Worker only accepts data: urls as URL objects */
        default: new URL("data:text/javascript,") as unknown as string,
    };
});

const fixtures = path.join(import.meta.dirname, "__fixtures__");

let stdout: MockInstance<typeof console.log>;
let stderr: MockInstance<typeof console.error>;
let build: MockInstance<Generator["build"]>;

function getOutput(spy: typeof stdout | typeof stderr): string {
    return spy.mock.calls.map((args) => args.map(String).join(" ")).join("\n");
}

beforeEach(() => {
    stdout = vi.spyOn(console, "log").mockImplementation(() => undefined);
    stderr = vi.spyOn(console, "error").mockImplementation(() => undefined);
    build = vi.spyOn(Generator.prototype, "build").mockResolvedValue([]);
});

afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
});

describe("--version", () => {
    it.each(["-v", "--version"])("%s should print version", async (flag) => {
        expect.assertions(2);
        const exitCode = await run([flag], fixtures);
        expect(exitCode).toBe(0);
        expect(getOutput(stdout)).toBe(pkg.version);
    });
});

describe("--help", () => {
    it.each(["-h", "--help"])("%s should print usage", async (flag) => {
        expect.assertions(2);
        const exitCode = await run([flag], fixtures);
        expect(exitCode).toBe(0);
        expect(getOutput(stdout)).toContain("Usage: fk-docs-generator");
    });
});

describe("invalid usage", () => {
    it("should fail when no command is given", async () => {
        expect.assertions(3);
        const exitCode = await run([], fixtures);
        expect(exitCode).toBe(1);
        expect(getOutput(stderr)).toContain("No command given");
        expect(getOutput(stderr)).toContain("Usage: fk-docs-generator");
    });

    it("should fail on unknown command", async () => {
        expect.assertions(2);
        const exitCode = await run(["foo"], fixtures);
        expect(exitCode).toBe(1);
        expect(getOutput(stderr)).toContain(`Unknown command "foo"`);
    });

    it("should fail on unexpected positional arguments", async () => {
        expect.assertions(4);
        const cwd = path.join(fixtures, "alternative");
        const exitCode = await run(["build", "custom.config.ts", "foo"], cwd);
        expect(exitCode).toBe(1);
        expect(build).not.toHaveBeenCalled();
        expect(getOutput(stderr)).toContain(
            `Unexpected argument(s): "custom.config.ts", "foo"`,
        );
        expect(getOutput(stderr)).toContain("Usage: fk-docs-generator");
    });

    it("should fail on unknown option", async () => {
        expect.assertions(2);
        const exitCode = await run(["--foo", "build"], fixtures);
        expect(exitCode).toBe(1);
        expect(getOutput(stderr)).toContain("Usage: fk-docs-generator");
    });
});

describe("build", () => {
    it("should build using default configuration file", async () => {
        expect.assertions(2);
        const cwd = path.join(fixtures, "valid");
        const exitCode = await run(["build"], cwd);
        expect(exitCode).toBe(0);
        expect(build).toHaveBeenCalledTimes(1);
    });

    it.each(["-c", "--config"])(
        "%s should use alternative configuration file",
        async (flag) => {
            expect.assertions(2);
            const cwd = path.join(fixtures, "alternative");
            const exitCode = await run(
                ["build", flag, "custom.config.ts"],
                cwd,
            );
            expect(exitCode).toBe(0);
            expect(build).toHaveBeenCalledTimes(1);
        },
    );

    it("should fail when no configuration file is found", async () => {
        expect.assertions(3);
        const cwd = path.join(fixtures, "empty");
        const exitCode = await run(["build"], cwd);
        expect(exitCode).toBe(1);
        expect(build).not.toHaveBeenCalled();
        expect(getOutput(stderr)).toContain(
            "No configuration file found, expected docs.config.{js,cjs,mjs,ts,cts,mts}",
        );
    });

    it("should fail when multiple configuration files are found", async () => {
        expect.assertions(3);
        const cwd = path.join(fixtures, "multiple");
        const exitCode = await run(["build"], cwd);
        expect(exitCode).toBe(1);
        expect(build).not.toHaveBeenCalled();
        expect(getOutput(stderr)).toBe(
            [
                "Multiple configuration files found, use --config to select which one to use",
                "",
                "- docs.config.mjs",
                "- docs.config.ts",
            ].join("\n"),
        );
    });

    it("should use --config when multiple configuration files are found", async () => {
        expect.assertions(2);
        const cwd = path.join(fixtures, "multiple");
        const exitCode = await run(["build", "-c", "docs.config.ts"], cwd);
        expect(exitCode).toBe(0);
        expect(build).toHaveBeenCalledTimes(1);
    });

    it.each([["-c", ""], ["--config", ""], ["--config="]])(
        "should fail when given configuration file is empty (%s)",
        async (...flag) => {
            expect.assertions(3);
            const cwd = path.join(fixtures, "valid");
            const exitCode = await run(["build", ...flag], cwd);
            expect(exitCode).toBe(1);
            expect(build).not.toHaveBeenCalled();
            expect(getOutput(stderr)).toBe(
                "Configuration file path must not be empty",
            );
        },
    );

    it("should fail when given configuration file does not exist", async () => {
        expect.assertions(2);
        const cwd = path.join(fixtures, "valid");
        const exitCode = await run(["build", "-c", "missing.config.ts"], cwd);
        expect(exitCode).toBe(1);
        expect(getOutput(stderr)).toContain(
            `Configuration file "missing.config.ts" does not exist`,
        );
    });

    it("should fail when default export is not a Generator", async () => {
        expect.assertions(3);
        const cwd = path.join(fixtures, "invalid");
        const exitCode = await run(["build"], cwd);
        expect(exitCode).toBe(1);
        expect(build).not.toHaveBeenCalled();
        expect(getOutput(stderr)).toContain(
            "must default export a Generator instance",
        );
    });

    it("should fail when build fails", async () => {
        expect.assertions(2);
        const error = new Error("build failed");
        build.mockRejectedValue(error);
        const cwd = path.join(fixtures, "valid");
        const exitCode = await run(["build"], cwd);
        expect(exitCode).toBe(1);
        expect(stderr).toHaveBeenCalledWith(error);
    });

    it("should fail when a processor reports an error", async () => {
        expect.assertions(1);
        build.mockImplementation(() => {
            /* simulates `context.error()` */
            process.exitCode = 1;
            return Promise.resolve([]);
        });
        const cwd = path.join(fixtures, "valid");
        const exitCode = await run(["build"], cwd);
        expect(exitCode).toBe(1);
    });

    it("should print pretty error when build fails", async () => {
        expect.assertions(2);
        const error = Object.assign(new Error("build failed"), {
            prettyError: () => "pretty error message",
        });
        build.mockRejectedValue(error);
        const cwd = path.join(fixtures, "valid");
        const exitCode = await run(["build"], cwd);
        expect(exitCode).toBe(1);
        expect(getOutput(stderr)).toBe("pretty error message");
    });
});
