import { existsSync } from "node:fs";
import cliProgress from "cli-progress";
import { type Cache, fileResource } from "../cache";
import { type DocumentPage, isDocumentPage } from "../document";
import { type Processor } from "../processor";
import { render } from "./render";
import { setRenderFingerprints } from "./render-fingerprints";
import { type RenderOptions } from "./render-options";

const progressbar = new cliProgress.SingleBar({
    format: " {bar} {percentage}% | {value}/{total} documents | {filename}",
    barCompleteChar: "\u{2588}",
    barIncompleteChar: "\u{2591}",
    hideCursor: true,
    clearOnComplete: true,
});

/**
 * Test if a document is unchanged since it was last rendered, i.e. neither the
 * document or any of its dependencies has been modified and the files
 * generated are still present.
 */
async function isUnchanged(cache: Cache, doc: DocumentPage): Promise<boolean> {
    const resource = fileResource(doc.fileInfo.fullPath);
    const output = await cache.get(resource, "output", { deep: true });
    return output?.every((it) => existsSync(it)) ?? false;
}

export function nunjucksProcessor(
    options: Omit<
        RenderOptions,
        "templateBlocks" | "templateData" | "addResource"
    >,
): Processor {
    return {
        after: ["render"],
        name: "nunjucks-renderer",
        async handler(context) {
            function renderDocument(doc: DocumentPage): Promise<string | null> {
                return render(doc, context.docs, {
                    ...options,
                    exampleFileMatcher: context.exampleFileMatcher,
                    nav: {
                        topnav: context.topnav,
                        sidenav: context.sidenav,
                    },
                    templateBlocks: context.getAllTemplateBlocks(),
                    templateData: context.getAllTemplateData(),
                    vendors: context.vendors,
                    linkResolvers: options.linkResolvers,
                    addResource(dst, src) {
                        context.addResource(dst, src);
                    },
                });
            }

            const { cache, i18n: _i18n, ...site } = options;
            await setRenderFingerprints(cache, {
                nav: { topnav: context.topnav, sidenav: context.sidenav },
                templateFolders: options.templateFolders,
                templateBlocks: context.getAllTemplateBlocks(),
                site: {
                    ...site,
                    templateData: context.getAllTemplateData(),
                    vendors: context.vendors,
                },
            });

            const formats = new Set(["markdown", "json"]);
            const docs = context.docs.filter(isDocumentPage).filter((it) => {
                /* the nunjucks process primarly renders markdown documents but
                 * for legacy reasons it also renders raw json files */
                if (!formats.has(it.format)) {
                    return false;
                }
                return it.fileInfo.outputName;
            });

            progressbar.start(docs.length, 0, {
                filename: docs.length > 0 ? docs[0].fileInfo.fullPath : "",
            });

            const generatedFiles: string[] = [];
            try {
                for (const doc of docs) {
                    const filePath = (await isUnchanged(cache, doc))
                        ? null
                        : await renderDocument(doc);
                    if (filePath) {
                        generatedFiles.push(filePath);
                    }
                    progressbar.increment(1, {
                        filename: doc.fileInfo.fullPath,
                    });
                }
            } finally {
                progressbar.stop();
            }

            const rendered = generatedFiles.length;
            const unchanged = docs.length - rendered;
            context.log(
                rendered,
                "documents rendered,",
                unchanged,
                "unchanged",
            );
            return generatedFiles;
        },
    };
}
