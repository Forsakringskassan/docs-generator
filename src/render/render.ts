import { copyFileSync, existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import pathPosix from "node:path/posix";
import { promisify, styleText } from "node:util";
import { Worker } from "node:worker_threads";
import isCI from "is-ci";
import nunjucks from "nunjucks";
import { type AssetInfo } from "../assets";
import { type Document, type DocumentPage, type FileInfo } from "../document";
import {
    type CompileMessage,
    type CompileResponse,
    type CompileResult,
    type ExampleCompileTask,
    type ExampleStandaloneTask,
    generateExample,
    workerUrl as exampleWorkerUrl,
} from "../examples";
import { type LinkResolver } from "../link-resolver";
import {
    type NavigationLeaf,
    type NavigationNode,
    type NavigationSection,
    isNavigationSection,
    sortNavigationTree,
} from "../navigation";
import { type FileMatcher, getFingerprint, getOutputFilePath } from "../utils";
import { type VendorAsset } from "../vendor";
import { createMarkdownRenderer } from "./create-markdown-renderer";
import * as filter from "./filter";
import { findTemplate } from "./find-template";
import { type RenderOptions } from "./render-options";
import { TemplateLoader } from "./template-loader";
import { TemplateRenderError } from "./template-render-error";

interface ActiveNavigationLeaf extends NavigationLeaf {
    active: boolean;
}

interface ActiveNavigationSection extends NavigationSection {
    active: boolean;
}

type ActiveNavigationNode = ActiveNavigationLeaf | ActiveNavigationSection;

const exampleWorker = new Worker(exampleWorkerUrl);

exampleWorker.unref();

let taskRef = 1;
let loader: TemplateLoader | null = null;

function haveOutputFile(
    fileInfo: FileInfo,
): fileInfo is FileInfo & { outputName: string } {
    return fileInfo.outputName !== false;
}

function fillActiveNavigation(
    doc: Document,
    node: NavigationSection,
): ActiveNavigationSection;
function fillActiveNavigation(
    doc: Document,
    node: NavigationLeaf,
): ActiveNavigationLeaf;
function fillActiveNavigation(
    doc: Document,
    node: NavigationNode,
): ActiveNavigationNode;
function fillActiveNavigation(
    doc: Document,
    node: NavigationNode,
): ActiveNavigationNode {
    if (isNavigationSection(node)) {
        const children = node.children.map((it) =>
            fillActiveNavigation(doc, it),
        );
        const active = children.some((it) => it.active);
        return {
            ...node,
            active,
            children,
        };
    }
    const active = doc.id === node.id;
    return {
        ...node,
        active,
    };
}

function findSidenav(
    doc: DocumentPage,
    tree: NavigationSection,
): ActiveNavigationNode | undefined {
    const { path, name } = doc.fileInfo;
    const category = path === "." ? name : path.split("/", 2)[1];
    const sidenav = tree.children
        .filter(isNavigationSection)
        .find((it) => it.key === `./${category}`);
    if (sidenav) {
        return fillActiveNavigation(doc, sidenav);
    }
}

function cache(
    cacheFolder: string,
    outputFolder: string,
): (it: { outputFile: string }) => boolean {
    return (it: { outputFile: string }) => {
        const cacheFile = path.join(cacheFolder, it.outputFile);
        const outputFile = path.join(outputFolder, it.outputFile);
        /* @todo technical debt: shame on me, doing side-effects in a filter function :( and not even async */
        if (existsSync(cacheFile)) {
            copyFileSync(cacheFile, outputFile);
            return false;
        }
        return true;
    };
}

async function compileExamples(options: {
    fileInfo: FileInfo;
    cacheFolder: string;
    outputFolder: string;
    tasks: ExampleCompileTask[];
    assets: AssetInfo[];
    vendors: VendorAsset[];
}): Promise<CompileResult[]> {
    const { fileInfo, tasks, assets, vendors } = options;
    if (tasks.length === 0) {
        return [];
    }

    const external = [
        ...assets.map((it) => it.name),
        ...vendors.map((it) => it.package),
    ];
    const cacheFolder = path.posix.join(options.cacheFolder, fileInfo.path);
    const outputFolder = path.posix.join(options.outputFolder, fileInfo.path);
    const cacheMiss = cache(cacheFolder, outputFolder);
    const dirtyTasks = tasks.filter(cacheMiss);
    /* skip forking if there are no tasks to be run anyway */
    if (dirtyTasks.length === 0) {
        return [];
    }
    const ref = taskRef++;
    const message: CompileMessage = {
        message: "compile",
        ref,
        outputFolder,
        external,
        tasks: dirtyTasks,
    };

    return new Promise((resolve, reject) => {
        function onmessage(message: CompileResponse<number>): void {
            if (message.ref !== ref) {
                return;
            }
            exampleWorker.off("message", onmessage);
            exampleWorker.off("error", onerror);
            resolve(message.results);
        }

        function onerror(err: Error): void {
            reject(err);
        }

        exampleWorker.on("message", onmessage);
        exampleWorker.on("error", onerror);
        exampleWorker.postMessage(message);
    });
}

async function compileStandalones(options: {
    fileInfo: FileInfo;
    cacheFolder: string;
    outputFolder: string;
    templateFolders: string[];
    tasks: ExampleStandaloneTask[];
    renderTemplate(this: void, name: string, context: object): Promise<string>;
    templateData: Record<string, unknown>;
}): Promise<void> {
    const { fileInfo, tasks, renderTemplate, templateData, templateFolders } =
        options;
    if (tasks.length === 0) {
        return;
    }

    const cacheFolder = path.posix.join(options.cacheFolder, fileInfo.path);
    const outputFolder = path.posix.join(options.outputFolder, fileInfo.path);
    const cacheMiss = cache(cacheFolder, outputFolder);
    const dirtyTasks = tasks.filter(cacheMiss);

    const standaloneTemplate = findTemplate(
        templateFolders,
        fileInfo,
        "example",
    );
    for (const task of dirtyTasks) {
        const outputFile = path.join(outputFolder, task.outputFile);
        const content = await renderTemplate(standaloneTemplate, {
            ...templateData,
            content: task.content,
        });
        await fs.writeFile(outputFile, content, "utf8");
    }
}

/**
 * @internal
 */
export function createTemplateLoader(folders: string[]): TemplateLoader {
    loader = new TemplateLoader(folders);
    return loader;
}

function stripPrettierComments(content: string): string {
    return content.replaceAll(/\s*<!-- prettier-ignore -->\s*/g, "");
}

/**
 * @internal
 */
export async function render(
    doc: DocumentPage,
    docs: Document[],
    options: RenderOptions & {
        readonly exampleFileMatcher: FileMatcher;
        readonly nav: {
            readonly topnav: NavigationSection;
            readonly sidenav: NavigationSection;
        };
        readonly vendors: VendorAsset[];
        readonly linkResolvers: LinkResolver[];
    },
): Promise<string | null> {
    const { fileInfo } = doc;
    const {
        i18n,
        outputFolder,
        cacheFolder,
        exampleFileMatcher,
        nav,
        templateFolders,
        vendors,
        linkResolvers,
    } = options;

    /* skip rendering files which have no output */
    if (!haveOutputFile(fileInfo)) {
        return null;
    }

    /* ensure output directory exists */
    const dst = getOutputFilePath(outputFolder, fileInfo);
    const mkdir = fs.mkdir(path.dirname(dst), { recursive: true });

    const topnav = nav.topnav;
    const sidenav = findSidenav(doc, nav.sidenav);
    if (sidenav && isNavigationSection(sidenav)) {
        sortNavigationTree(sidenav);
    }

    const njk = new nunjucks.Environment(loader, { autoescape: false });
    const asyncRender = promisify<string, object, string>(njk.render); // eslint-disable-line @typescript-eslint/unbound-method -- technical debt */
    const renderTemplate = asyncRender.bind(njk);
    const template = findTemplate(templateFolders, doc.fileInfo, doc);
    const templateData = {
        ...options.templateData,
        $t: i18n.t,
        site: options.site,
        doc,
        get layoutClass() {
            return `layout--${doc.template.replaceAll(".", "--")}`;
        },
        topnav,
        rootUrl(doc: DocumentPage) {
            const { fileInfo } = doc;
            const relative = pathPosix.relative(fileInfo.path, ".");
            return relative !== "" ? relative : ".";
        },
        sidenav,
        vendors,
        importmap(doc: DocumentPage): string {
            const assets = Object.values(templateData.assets).filter(
                (it) => it.importmap,
            );
            const imports = Object.fromEntries([
                ...vendors.map((it): [PropertyKey, string] => {
                    return [it.package, filter.relative(it.publicPath, doc)];
                }),
                ...assets.map((it): [PropertyKey, string] => {
                    return [it.name, filter.relative(it.publicPath, doc)];
                }),
            ]);
            const integrity = Object.fromEntries([
                ...vendors.map((it): [PropertyKey, string] => {
                    return [filter.relative(it.publicPath, doc), it.integrity];
                }),
                ...assets.map((it): [PropertyKey, string] => {
                    return [filter.relative(it.publicPath, doc), it.integrity];
                }),
            ]);
            const importmap = { imports, integrity };
            return JSON.stringify(importmap, null, 2);
        },
    };

    const generatedExamples: ExampleCompileTask[] = [];
    const generatedStandalone: ExampleStandaloneTask[] = [];
    const page = pathPosix.join(fileInfo.path, fileInfo.outputName);
    const occurrences = new Map<string, number>();

    const markdownRenderer = createMarkdownRenderer({
        docs,
        generateExample({ source, language, filename, tags }) {
            const example = generateExample({
                source,
                language,
                filename,
                parent: fileInfo.fullPath,
                page,
                occurrences,
                setupPath: options.setupPath,
                exampleFolders: options.exampleFolders,
                tags,
                fileMatcher: exampleFileMatcher,
            });

            if (example.output) {
                const { dir, name } = path.parse(example.output);
                if (example.task) {
                    generatedExamples.push(example.task);
                }
                generatedStandalone.push({
                    outputFile: path.join(dir, `${name}.html`),
                    content: example.markup,
                });
            }

            return example;
        },
        getImportedSource(filename) {
            const context = `when importing example from "${fileInfo.fullPath}"`;
            const match = exampleFileMatcher(filename, context);
            return readFileSync(match, "utf8");
        },
        addResource(dst, src) {
            if (!existsSync(src)) {
                throw new Error(`Failed to find image "${src}"`);
            }
            options.addResource(dst, src);
        },
        handleSoftError(error) {
            /* rethrow error so we get hard fails on everything */
            if (isCI) {
                throw error;
            }

            /* eslint-disable no-console -- expected to log */
            process.stdout.write("\u{7}"); // bell
            console.warn("");
            console.warn(
                styleText("yellow", `Warning ${error.code}: ${error.message}`),
            );
            console.warn("Filename:", doc.fileInfo.fullPath);
            console.warn("Details:", error.details);
            /* eslint-enable no-console */

            return "";
        },
        messagebox: options.markdown.messagebox,
        linkResolvers,
        templateData,
    });

    njk.addFilter("marked", (content: string) => {
        return markdownRenderer.render(doc, content);
    });
    njk.addFilter("json", filter.json);
    njk.addFilter("dump", filter.dump);
    njk.addFilter("relative", filter.relative);
    njk.addFilter("take", filter.take);
    njk.addExtension("BlockContainer", {
        tags: ["container"],
        parse(parser, nodes) {
            /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call -- upstream api is untyped */
            const tok = parser.nextToken();
            const args = parser.parseSignature(null, true);
            parser.advanceAfterBlockEnd(tok.value);
            return new nodes.CallExtensionAsync(this, "run", args, []);
            /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call */
        },
        async run(
            { ctx }: { ctx: Record<string, unknown> },
            container: string,
            callback: (
                err: Error | null,
                data: nunjucks.runtime.SafeString,
            ) => void,
        ) {
            const blocks = options.templateBlocks.get(container) ?? [];
            const promises = blocks.map(({ renderer }) => {
                if ("filename" in renderer) {
                    const data = renderer.data as object;
                    return renderTemplate(renderer.filename, {
                        ...ctx,
                        ...data,
                    });
                }
                if ("render" in renderer) {
                    return Promise.resolve(renderer.render());
                }
                return Promise.resolve("");
            });
            const content = await Promise.all(promises);
            const markup = content.join("");
            callback(null, new nunjucks.runtime.SafeString(markup));
        },
    } as nunjucks.Extension);

    await mkdir;

    let content;
    try {
        content = stripPrettierComments(
            await renderTemplate(template, templateData),
        );
    } catch (err: unknown) {
        const filename = fileInfo.fullPath;
        if (err instanceof Error && err.name === "Template render error") {
            /* recreate nunjucks template errors to be a bit more useful and readable */
            throw new TemplateRenderError(err.message, filename);
        }
        const prefix = `Failed to render "${filename}"`;
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`${prefix}: ${message}`, { cause: err });
    }

    const expandedDst = dst.replaceAll(/\[([\s\S]+)\]/g, (match, key) => {
        if (key === "hash") {
            return getFingerprint(doc.body);
        }
        return match;
    });
    const writeFile = fs.writeFile(expandedDst, content, "utf8");

    try {
        const assets = Object.values(templateData.assets).filter(
            (it) => it.importmap,
        );
        const results = await compileExamples({
            fileInfo,
            cacheFolder,
            outputFolder,
            tasks: generatedExamples,
            assets,
            vendors,
        });
        const inputs = new Set(results.flatMap((it) => [...it.inputs]));

        options.addDependencies(doc.fileInfo.fullPath, inputs);
    } catch (err: unknown) {
        const prefix = `Failed to compile examples from "${fileInfo.fullPath}"`;
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`${prefix}: ${message}`, { cause: err });
    }

    try {
        await compileStandalones({
            fileInfo,
            cacheFolder,
            outputFolder,
            templateFolders,
            tasks: generatedStandalone,
            renderTemplate,
            templateData,
        });
    } catch (err: unknown) {
        const prefix = `Failed to render standalone examples from "${fileInfo.fullPath}"`;
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`${prefix}: ${message}`, { cause: err });
    }

    await writeFile;
    return dst;
}
