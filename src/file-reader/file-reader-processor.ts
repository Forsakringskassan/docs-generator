import fs from "node:fs/promises";
import path from "node:path";
import { type Document } from "../document";
import { type Processor } from "../processor";
import { type ProcessorContext } from "../processor-context";
import { difference } from "../utils";
import { type FileReaderFactory } from "./file-reader";
import { type FileReaderOptions } from "./file-reader-options";
import { type SourceFiles } from "./source-files";

async function glob(pattern: string): Promise<string[]> {
    const cwd = process.cwd();
    const iterator = fs.glob(pattern, { withFileTypes: true });
    const ents = await Array.fromAsync(iterator);
    return ents
        .filter((st) => st.isFile())
        .map((st) => path.relative(cwd, path.join(st.parentPath, st.name)));
}

async function globAll(
    pattern: string | string[] | undefined,
): Promise<Set<string>> {
    if (!pattern) {
        return new Set();
    }

    if (!Array.isArray(pattern)) {
        pattern = [pattern];
    }

    const results = await Promise.all(pattern.map(glob));
    return new Set(results.flat());
}

function getHandler(
    result: Promise<Document[]> | FileReaderFactory,
): FileReaderFactory {
    return typeof result === "function" ? result : () => result;
}

async function getDocumentsForSource(
    context: ProcessorContext,
    src: Partial<SourceFiles>,
    index: number,
    options: FileReaderOptions,
): Promise<Document[]> {
    const { transform, filter = () => true } = src;
    const include = await globAll(src.include);
    const exclude = await globAll(src.exclude);
    const files = Array.from(difference(include, exclude));
    let showWarning = true;
    const promises = files.map(async (it) => {
        if (!src.fileReader) {
            if (showWarning) {
                const lines = JSON.stringify(src, null, 2).split("\n");
                context.error(
                    `"${it}" ignored: \`fileReader\` property was not specified in configuration.`,
                );
                context.error();
                context.error(
                    `The file was matched from sourceFiles[${index}]:`,
                );
                for (const line of lines) {
                    context.error("  ", line);
                }
                context.error();
                context.error("This warning is only shown once.");
                showWarning = false;
            }

            return [];
        }

        const result = getHandler(src.fileReader(it, src.basePath));
        const allDocs = await result(options);
        const docs = allDocs.filter(filter);
        if (transform) {
            return docs.map((it) => transform(it));
        }
        return docs;
    });
    const docs = await Promise.all(promises);
    return docs.flat();
}

async function getAllDocuments(
    context: ProcessorContext,
    sourceFiles: SourceFiles[],
    options: FileReaderOptions,
): Promise<Document[]> {
    const result = await Promise.all(
        sourceFiles.map((entry, index) => {
            return getDocumentsForSource(context, entry, index, options);
        }),
    );
    return result.flat();
}

/**
 * @internal
 */
export function fileReaderProcessor(
    sourceFiles: SourceFiles[],
    options: FileReaderOptions,
): Processor {
    return {
        // eslint-disable-next-line @typescript-eslint/no-deprecated -- tecnical debt
        stage: "generate-docs",
        name: "file-reader-processor",
        async handler(context) {
            const result = await getAllDocuments(context, sourceFiles, options);
            context.addDocument(result);
            context.log(result.length, "documents found");
        },
    };
}
