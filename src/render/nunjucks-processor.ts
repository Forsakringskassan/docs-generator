import cliProgress from "cli-progress";
import { type DocumentPage, isDocumentPage } from "../document";
import {
    type ExampleDependencies,
    exampleDependenciesKey,
    exampleDependenciesState,
} from "../examples/example-dependencies-state";
import { type Processor } from "../processor";
import { render } from "./render";
import { type RenderOptions } from "./render-options";

const FULL_BLOCK = "\u{2588}";
const LIGHT_SHADE = "\u{2591}";

const progressbar = new cliProgress.SingleBar({
    format: " {bar} {percentage}% | {value}/{total} documents | {filename}",
    barCompleteChar: FULL_BLOCK,
    barIncompleteChar: LIGHT_SHADE,
    hideCursor: true,
    clearOnComplete: true,
});

export function nunjucksProcessor(
    options: Omit<
        RenderOptions,
        | "templateBlocks"
        | "templateData"
        | "addResource"
        | "addCompiledExamples"
    >,
): Processor {
    return {
        after: ["render"],
        name: "nunjucks-renderer",
        async handler(context) {
            const dependencies: ExampleDependencies = new Map();
            context.setState(exampleDependenciesState, dependencies);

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
                    addCompiledExamples(results) {
                        for (const { parent, sourceFile, inputs } of results) {
                            const key = exampleDependenciesKey(
                                parent,
                                sourceFile,
                            );
                            dependencies.set(key, inputs);
                        }
                    },
                });
            }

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
                    const filePath = await renderDocument(doc);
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

            context.log(docs.length, "documents rendered");
            return generatedFiles;
        },
    };
}
