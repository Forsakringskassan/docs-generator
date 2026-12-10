/* eslint-disable no-console -- cli tool, expected to log */

import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import pkg from "../../package.json" with { type: "json" };
import { Generator } from "../generator";
import { hasPrettyError } from "../utils";

/**
 * Error caused by user input, printed without stacktrace.
 */
class CliError extends Error {
    private readonly details: string[];

    /**
     * @param message - Error message.
     * @param details - Optional list of details printed as a list after the
     * message.
     */
    public constructor(message: string, details: string[] = []) {
        super(message);
        this.details = details;
    }

    public prettyError(): string {
        if (this.details.length === 0) {
            return this.message;
        }
        const list = this.details.map((it) => `- ${it}`);
        return [this.message, "", ...list].join("\n");
    }
}

const defaultConfigPattern = "docs.config.{js,cjs,mjs,ts,cts,mts}";

const usage = `Usage: fk-docs-generator [options] <command>

Commands:
  build                 Build documentation.

Options:
  -c, --config <file>   Use an alternative configuration file
                        (default: ${defaultConfigPattern}).
  -h, --help            Show this help.
  -v, --version         Show version.
`;

async function findConfigFile(
    cwd: string,
    config: string | undefined,
): Promise<string> {
    if (config !== undefined) {
        if (config === "") {
            throw new CliError("Configuration file path must not be empty");
        }
        const filePath = path.resolve(cwd, config);
        if (!existsSync(filePath)) {
            throw new CliError(`Configuration file "${config}" does not exist`);
        }
        return filePath;
    }
    const matches = await Array.fromAsync(
        fs.glob(defaultConfigPattern, { cwd }),
    );
    if (matches.length === 0) {
        throw new CliError(
            `No configuration file found, expected ${defaultConfigPattern}`,
        );
    }
    if (matches.length > 1) {
        throw new CliError(
            "Multiple configuration files found, use --config to select which one to use",
            matches.toSorted((a, b) => a.localeCompare(b)),
        );
    }
    return path.join(cwd, matches[0]);
}

async function loadConfig(filePath: string): Promise<Generator> {
    const module = (await import(pathToFileURL(filePath).href)) as {
        default?: unknown;
    };
    if (!(module.default instanceof Generator)) {
        throw new CliError(
            `"${filePath}" must default export a Generator instance`,
        );
    }
    return module.default;
}

/**
 * Run the cli tool with given arguments.
 *
 * @internal
 * @param argv - Arguments (excluding node binary and script).
 * @param cwd - Working directory used to resolve configuration file.
 * @returns Exit code.
 */
export async function run(
    argv: string[],
    cwd: string = process.cwd(),
): Promise<number> {
    let args;
    try {
        args = parseArgs({
            args: argv,
            allowPositionals: true,
            options: {
                config: { type: "string", short: "c" },
                help: { type: "boolean", short: "h" },
                version: { type: "boolean", short: "v" },
            },
        });
    } catch (err: unknown) {
        console.error(err instanceof Error ? err.message : err);
        console.error();
        console.error(usage);
        return 1;
    }

    const { values, positionals } = args;

    if (values.version) {
        console.log(pkg.version);
        return 0;
    }

    if (values.help) {
        console.log(usage);
        return 0;
    }

    const [command, ...extra] = positionals;
    if (command !== "build") {
        console.error(
            command ? `Unknown command "${command}"` : "No command given",
        );
        console.error();
        console.error(usage);
        return 1;
    }

    if (extra.length > 0) {
        const quoted = extra.map((it) => `"${it}"`).join(", ");
        console.error(`Unexpected argument(s): ${quoted}`);
        console.error();
        console.error(usage);
        return 1;
    }

    try {
        const filePath = await findConfigFile(cwd, values.config);
        const docs = await loadConfig(filePath);
        await docs.build();
        /* processors report errors with `context.error()`, which sets
         * `process.exitCode` without throwing */
        return Number(process.exitCode ?? 0) === 0 ? 0 : 1;
    } catch (err: unknown) {
        console.error(hasPrettyError(err) ? err.prettyError() : err);
        return 1;
    }
}
