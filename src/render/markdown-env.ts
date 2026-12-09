import { type Env } from "markdown-it";
import { type Document, type FileInfo } from "../document";

/**
 * @internal
 */
export interface MarkdownNamedExample {
    name: string;
    tags: string[];
    content: string;
    language: string;
}

/**
 * @internal
 */
export interface MarkdownEnv extends Env {
    fileInfo: FileInfo;

    /** Set of all heading IDs present (so far) in the markdown document */
    ids: Set<string>;

    /** suffix counter for duplicated ids */
    idDuplicateSuffix: number;

    /** Inventory of all named examples in this document */
    namedExamples: Map<string, MarkdownNamedExample>;

    /** The current heading level */
    currentHeading: number;

    /** The documents which content has been included from (so far) */
    includedDocuments?: Set<Document>;
}
