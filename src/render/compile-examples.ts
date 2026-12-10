import path from "node:path/posix";
import pkg from "../../package.json" with { type: "json" };
import { type Cache, fileResource } from "../cache";
import { type CompileResult, type ExampleCompileTask } from "../examples";
import { getIntegrity } from "../utils";

/**
 * @internal
 */
export interface CompileExamplesOptions {
    cache: Cache;

    /** Directory where the compiled examples are written */
    outputFolder: string;

    /** External libraries */
    external: string[];

    /** The examples to compile */
    tasks: ExampleCompileTask[];

    /** Callback to compile examples */
    compile(
        this: void,
        options: {
            outputFolder: string;
            external: string[];
            tasks: ExampleCompileTask[];
        },
    ): Promise<CompileResult[]>;
}

/**
 * Compile the examples which has not already been compiled.
 *
 * Each compiled example is stored in the cache as a resource (the output
 * file) with the files it was compiled from as dependencies. An example is
 * compiled again if the generated sourcecode changes, a dependency is
 * modified or the output file is missing.
 *
 * @internal
 * @returns The resources of all the examples, including the ones not compiled.
 */
export async function compileExamples(
    options: CompileExamplesOptions,
): Promise<string[]> {
    const { cache, outputFolder, external, tasks, compile } = options;
    const getResource = (task: ExampleCompileTask): string => {
        return fileResource(path.join(outputFolder, task.outputFile));
    };
    const getSource = (task: ExampleCompileTask): string => {
        return getIntegrity(
            JSON.stringify([pkg.version, external, task.sourcecode]),
        );
    };

    const dirtyTasks: ExampleCompileTask[] = [];
    for (const task of tasks) {
        const compiledFrom = await cache.get(
            getResource(task),
            "compiledFrom",
            {
                deep: true,
            },
        );
        if (compiledFrom !== getSource(task)) {
            dirtyTasks.push(task);
        }
    }

    /* skip compiling if there are no tasks to be run anyway */
    if (dirtyTasks.length > 0) {
        const results = await compile({
            outputFolder,
            external,
            tasks: dirtyTasks,
        });
        for (const result of results) {
            /* the sourcecode is part of the fingerprint so the file containing
             * the example is not needed as a dependency */
            const dependencies = Array.from(result.inputs)
                .filter((it) => it !== result.sourceFile)
                .map((it) => fileResource(it));
            const resource = getResource(result);
            await cache.set(resource, "dependencies", dependencies);
            await cache.set(resource, "compiledFrom", getSource(result));
        }
    }

    return tasks.map(getResource);
}
