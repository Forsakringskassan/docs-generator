import fs from "node:fs/promises";
import path from "node:path";
import fm from "front-matter";
import pkg from "../../package.json" with { type: "json" };
import {
    type Document,
    type DocumentPage,
    getDocumentBody,
    isDocumentPage,
    isDocumentPartial,
} from "../document";
import { type ExampleInputs, exampleInputsState } from "../examples";
import { type PartialFile, type SourceFiles } from "../file-reader";
import { type Manifest } from "../manifest";
import { type Processor, type ProcessorOptions } from "../processor";
import {
    findDocument,
    getFingerprint,
    getOutputFilePath,
    haveOutput,
    retryOnBusy,
    takeWhile,
    zip,
} from "../utils";
import { manifestState } from "./manifest-processor";

type ManifestPage = Manifest["pages"][number];
type ManifestExample = ManifestPage["examples"][number];

/**
 * Serializable metadata exported with extracted documentation.
 *
 * This interface can be augmented to describe application-specific metadata.
 *
 * @public
 * @since %version%
 */
/* eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style -- interface supports module augmentation */
export interface ExtractedDocsMetadata {
    [key: string]: unknown;
}

/**
 * Type representing the exported docs module when extracting markdown
 * documents.
 *
 * @privateRemarks
 *
 * Changes to this interface must be kept in sync with the output generated in
 * `writeDts()`.
 *
 * @public
 * @since %version%
 */
export interface ExtractedDocsModule {
    readonly generatorVersion: string;
    readonly version: string | null;
    readonly metadata: ExtractedDocsMetadata | null;
    readonly basePath: string;
    readonly exampleFolders: string[];
    readonly filesPath: string;
    readonly partialsPath: string;
    readonly linksPath: string;
    sourceFiles(this: void, src?: Partial<SourceFiles>): SourceFiles[];
}

/**
 * Options for `extractMarkdownProcessor`.
 *
 * @public
 */
export interface ExtractMarkdownOptions extends ProcessorOptions {
    /**
     * Folder to write docs to.
     */
    outputFolder: string;

    /**
     * Version written to the `version` field of the generated `index.mjs`.
     */
    version?: string;

    /**
     * Callback providing serializable metadata for the generated `index.mjs`.
     *
     * Called once per extraction and awaited. Missing callbacks and nullish
     * results are exported as `null`.
     */
    metadata?: () =>
        | ExtractedDocsMetadata
        | undefined
        | null
        | Promise<ExtractedDocsMetadata | undefined | null>;
}

/**
 * @internal
 */
export interface ApiContainerData {
    /** full matched string including the begin and end `:::` markers. */
    match: string;
    /** infostring tags */
    tags: string[];
    /** body of the container */
    content: string;
}

function equal<T>(values: [T, T]): boolean {
    return values[0] === values[1];
}

/**
 * Finds the common path segments from two paths.
 */
function commonPath(a: string, b: string): string {
    const it = zip(a.split(path.sep), b.split(path.sep));
    const common = Array.from(takeWhile(it, equal), (it) => it[0]);
    return common.join(path.sep);
}

function isNodeModule(filePath: string): boolean {
    return filePath.split(/[/\\]/).includes("node_modules");
}

/**
 * Get all source files used by an example, i.e. the example itself and all
 * local files it imports (directly or indirectly). Inline examples do not have
 * any source files.
 */
function getExampleSources(
    example: ManifestExample,
    exampleInputs: ExampleInputs,
): string[] {
    const { src } = example;
    if (!src) {
        return [];
    }
    const inputs = exampleInputs.get(src) ?? [];
    const local = Array.from(inputs).filter((it) => !isNodeModule(it));
    return [src, ...local];
}

function getDestination(src: string, outputFolder: string): string {
    const common = commonPath(path.resolve(outputFolder), path.resolve(src));
    const subpath = path.relative(common, path.resolve(src));
    return path.join(outputFolder, "files", subpath);
}

/**
 * Creates all folders needed for the destination files.
 *
 * @param files - Map of source file to destination file.
 */
async function createAllFolders(files: Map<string, string>): Promise<void> {
    const folders = new Set(
        Array.from(files.values(), (dst) => path.dirname(dst)),
    );
    const creating = Array.from(folders, (folder) => {
        return fs.mkdir(folder, { recursive: true });
    });
    await Promise.all(creating);
}

/**
 * Copies all files to their destination. The destination folders must already
 * exist.
 *
 * @param files - Map of source file to destination file.
 */
async function copyAllFiles(files: Map<string, string>): Promise<void> {
    const copying = Array.from(files, ([src, dst]) => {
        return retryOnBusy(() => fs.copyFile(src, dst));
    });
    await Promise.all(copying);
}

/**
 * Copies all example source files, including all local files imported by the
 * examples. Each file is copied once even if used by multiple examples or
 * pages, as concurrent copies to the same destination fail with `EBUSY` on
 * Windows.
 *
 * @internal
 * Files used by each compiled example are read from `options.exampleInputs`
 * (keyed by example source file), any file in `node_modules` is ignored.
 *
 * @param pages - Pages from the manifest.
 */
export async function extractExamples(
    pages: ManifestPage[],
    options: { outputFolder: string; exampleInputs?: ExampleInputs },
): Promise<void> {
    const { outputFolder, exampleInputs = new Map<string, Set<string>>() } =
        options;
    const uniqueFiles = new Set(
        pages
            .flatMap((page) => page.examples)
            .flatMap((example) => getExampleSources(example, exampleInputs)),
    );
    const files = new Map(
        Array.from(uniqueFiles, (src) => {
            return [src, getDestination(src, outputFolder)];
        }),
    );

    await createAllFolders(files);
    await copyAllFiles(files);
}

function isMarkdown(doc: DocumentPage): boolean {
    return doc.format === "markdown";
}

async function getFrontMatter(filePath: string): Promise<string> {
    const content = await fs.readFile(filePath, "utf8");
    const { attributes } = fm<Record<string, unknown>>(content);
    delete attributes.redirect_from;
    if (Object.keys(attributes).length === 0) {
        return "";
    }
    return `---\n${JSON.stringify(attributes)}\n---\n\n`;
}

function cmp(this: void, a: [string, string], b: [string, string]): number {
    return a[0].localeCompare(b[0]);
}

/**
 * Finds and replaces API container blocks in markdown content.
 *
 * ```md
 * ::: api foo bar
 * lorem ipsum
 * :::
 * ```
 *
 * Given the above example the `cb` callback would be called with:
 *
 * - `match` - the full string including the begin and end `:::` markers.
 * - `tags` - `["foo", "bar"]`.
 * - `content` - `"lorem ipsum"`.
 *
 * @internal
 * @param text - markdown content
 * @param cb - callback called once for every api container block
 * @returns updated markdown content
 */
export function findApiContainer(
    text: string,
    cb: (container: ApiContainerData) => string,
): string {
    const regex = /^:::[ \t]*api(?=[ \t]|\r?\n)([^\n]*)\n([\s\S]+?):::\n/gm;
    return text.replaceAll(regex, (match, info: string, rawContent: string) => {
        const content = rawContent.trim();
        const trimmedInfo = info.trim();
        const tags = trimmedInfo ? trimmedInfo.split(/\s+/) : [];
        return cb({ match, tags, content });
    });
}

/**
 * Extracts and replaces the API container with a placeholder value (later
 * stored in the `partials.json` file).
 *
 * @internal
 * @param docs - All available documents.
 * @param partials - Extracted partials are written to this map with the placeholder value as key.
 * @param container - Container data from `findApiContainer()`.
 * @returns updated markdown content.
 */
export function onApiContainer(
    docs: Document[],
    partials: Map<string, PartialFile>,
    container: ApiContainerData,
): string {
    const { match, tags, content } = container;

    const result = findDocument(docs, content);
    if (!result.document) {
        return match;
    }

    const { document, kind, reference } = result;
    if (!isDocumentPartial(document)) {
        return match;
    }

    const body = getDocumentBody(document, tags, {
        kind,
        reference,
    });
    const fingerprint = getFingerprint(body);
    const id = `partial:${document.format}:${fingerprint}`;

    partials.set(id, {
        id,
        format: document.format,
        body,
    });

    return `:::api\n${id}\n:::\n`;
}

async function extractDocument(
    doc: DocumentPage,
    docs: Document[],
    partials: Map<string, PartialFile>,
    options: { outputFolder: string },
): Promise<void> {
    const { outputFolder } = options;
    const markdown = findApiContainer(doc.body, (container) => {
        return onApiContainer(docs, partials, container);
    });

    const src = doc.fileInfo.fullPath;
    const dst = path.join(outputFolder, "files", doc.fileInfo.fullPath);
    const fm = await getFrontMatter(src);
    const content = `${fm}${markdown}`;

    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.writeFile(dst, content, "utf8");
}

async function extractDocuments(
    docs: Document[],
    partials: Map<string, PartialFile>,
    options: { outputFolder: string },
): Promise<void> {
    const files = docs
        .filter(isDocumentPage)
        .filter(isMarkdown)
        .filter(haveOutput)
        .map((doc) => extractDocument(doc, docs, partials, options));
    await Promise.all(files);
}

async function extractPartials(
    partials: Map<string, PartialFile>,
    options: { outputFolder: string },
): Promise<void> {
    const { outputFolder } = options;
    const dst = path.join(outputFolder, "partials.json");
    const content = JSON.stringify(Array.from(partials.values()), null, 2);
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.writeFile(dst, content, "utf8");
}

async function extractLinks(
    docs: Document[],
    options: { outputFolder: string },
): Promise<void> {
    const { outputFolder } = options;
    const links = new Map<string, string>();
    const pages = docs.filter(isDocumentPage).filter(haveOutput);
    for (const page of pages) {
        const path = getOutputFilePath("", page.fileInfo);
        links.set(page.id, path);
        if (!links.has(page.name)) {
            links.set(page.name, path);
        }
        for (const alias of page.alias) {
            if (!links.has(alias)) {
                links.set(alias, path);
            }
        }
    }
    const sorted = Array.from(links).toSorted(cmp);
    const entries = Object.fromEntries(sorted);
    const content = JSON.stringify(entries, null, 2);
    const dst = path.join(outputFolder, "links.json");
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.writeFile(dst, content, "utf8");
}

/**
 * Generates the lines of the `index.mjs` module.
 *
 * @internal
 */
export function generateIndex(options: {
    generatorVersion: string;
    version: string | null;
    metadata?: ExtractedDocsMetadata | null;
}): string[] {
    const { generatorVersion, version, metadata = null } = options;
    return [
        `import path from "node:path";`,
        `import { frontMatterFileReader, partialFileReader } from "@forsakringskassan/docs-generator";`,
        ``,
        `export const generatorVersion = ${JSON.stringify(generatorVersion)};`,
        `export const version = ${JSON.stringify(version)};`,
        `export const metadata = ${JSON.stringify(metadata)};`,
        `export const basePath = import.meta.dirname;`,
        `export const exampleFolders = [path.join(basePath, "files")];`,
        `export const filesPath = path.join(basePath, "files");`,
        `export const partialsPath = [path.join(basePath, "partials.json")];`,
        `export const linksPath = [path.join(basePath, "links.json")];`,
        ``,
        `export function sourceFiles(src = {}) {`,
        `    return [`,
        `        { `,
        `            include: path.join(filesPath, "**/*.md"),`,
        `            basePath: filesPath,`,
        `            fileReader: frontMatterFileReader,`,
        `            ...src`,
        `        },`,
        `        { `,
        `            include: path.join(basePath, "partials.json"),`,
        `            basePath,`,
        `            fileReader: partialFileReader,`,
        `        }`,
        `    ];`,
        `}`,
    ];
}

async function writeIndex(options: {
    outputFolder: string;
    version: string | null;
    metadata: ExtractedDocsMetadata | null;
}): Promise<void> {
    const { outputFolder, version, metadata } = options;
    const dst = path.join(outputFolder, "index.mjs");
    const lines = generateIndex({
        generatorVersion: pkg.version,
        version,
        metadata,
    });
    await fs.writeFile(dst, lines.join("\n"), "utf8");
}

async function writeDts(options: { outputFolder: string }): Promise<void> {
    const { outputFolder } = options;
    const dst = path.join(outputFolder, "index.d.mts");

    /* changes to this output must be in sync with the `ExtractedDocsModule` interface */
    const lines = [
        `import { ExtractedDocsMetadata, SourceFiles } from "@forsakringskassan/docs-generator";`,
        ``,
        `export declare const generatorVersion: string;`,
        `export declare const version: string | null;`,
        `export declare const metadata: ExtractedDocsMetadata | null;`,
        `export declare const basePath: string;`,
        `export declare const exampleFolders: string[];`,
        `export declare const filesPath: string;`,
        `export declare const partialsPath: string;`,
        `export declare const linksPath: string;`,
        ``,
        `export declare function sourceFiles(this: void, src?: Partial<SourceFiles>): SourceFiles[];`,
    ];

    await fs.writeFile(dst, lines.join("\n"), "utf8");
}

/**
 * Processor to extract and write examples to separate files.
 *
 * @public
 */
export function extractMarkdownProcessor(
    options: ExtractMarkdownOptions,
): Processor {
    const {
        enabled = true,
        outputFolder,
        version = null,
        metadata: metadataFn,
    } = options;

    return {
        after: "render",
        name: "extract-markdown-processor",
        async handler(context) {
            if (!enabled) {
                return;
            }

            if (!outputFolder) {
                throw new Error(
                    `"outputFolder" not set in "extractMarkdownProcessor(..)"`,
                );
            }

            const manifest = context.getState(manifestState);
            if (!manifest) {
                throw new Error(
                    `"extractMarkdownProcessor()" requires "manifestProcess()"`,
                );
            }

            /* clear and recreate old output folder */
            await fs.rm(outputFolder, { recursive: true, force: true });
            await fs.mkdir(outputFolder, { recursive: true });

            /* copy all resources from rendered pages */
            const partials = new Map<string, PartialFile>();
            await extractDocuments(context.docs, partials, { outputFolder });
            await extractPartials(partials, { outputFolder });
            await extractLinks(context.docs, { outputFolder });
            const exampleInputs =
                context.getState(exampleInputsState) ?? undefined;
            await extractExamples(manifest.pages, {
                outputFolder,
                exampleInputs,
            });

            /* write an index for programmatical usage */
            const metadata = (await metadataFn?.()) ?? null;
            await writeIndex({
                outputFolder,
                version,
                metadata,
            });
            await writeDts({ outputFolder });
        },
    };
}
