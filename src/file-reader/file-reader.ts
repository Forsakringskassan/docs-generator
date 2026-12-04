import { type Document } from "../document";
import { type FileReaderOptions } from "./file-reader-options";

/**
 * Read a file using options supplied by the generator.
 *
 * @public
 * @since %version%
 */
export type FileReaderFactory<T extends Document = Document> = (
    options: FileReaderOptions,
) => Promise<T[]>;

/**
 * Read and parse a file from disk to a doc-generator document.
 *
 * If a function is returned, it will be called with file reader options.
 *
 * Direct calls to file readers are not supported. Only pass them in to the
 * `fileReader` property in `SourceFiles`. If you need to transform or modify
 * the result use the `transform` property.
 *
 * @public
 */
export type FileReader = (
    filePath: string,
    basePath?: string,
) => Promise<Document[]> | FileReaderFactory;
