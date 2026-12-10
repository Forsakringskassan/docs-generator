import markdownIt from "markdown-it";
import markdownItDeflist from "markdown-it-deflist";
import { type Document, type DocumentPage } from "../document";
import { type ExampleResult } from "../examples/example-result";
import { type LinkResolver } from "../link-resolver";
import inlineTags from "./inline-tags";
import {
    codeInline,
    codePreview,
    containerRenderer,
    headingLevel,
    imageResources,
    paragraph,
    table,
    tabsRenderer,
} from "./markdown";
import { type MarkdownEnv } from "./markdown-env";
import { processInlineTags } from "./process-inline-tags";
import { type SoftErrorType } from "./soft-error";

/**
 * Options for [[createMarkdownRenderer]].
 *
 * @public
 */
export interface MarkdownOptions {
    /** List of all available documents */
    readonly docs: Document[];

    /** Callback for adding a static resource */
    addResource(this: void, dst: string, src: string): void;

    /** Callback when an example should be generated */
    generateExample(
        this: void,
        options: {
            source: string;
            language: string;
            filename: string;
            tags: string[];
        },
    ): ExampleResult;

    /** Callback to get source for an imported filename */
    getImportedSource(this: void, filename: string): string;

    /**
     * Handle error which can be recovered from.
     *
     * If a string is returned it replaces the intended content but otherwise
     * continues rendering.
     *
     * If the exception is rethrown it will cause the renderer to bail out.
     *
     * @param error - The error to be handled.
     * @returns A replacement string or rethrows error.
     */
    handleSoftError(this: void, error: SoftErrorType): string;

    /**
     * Options for messagebox container.
     */
    messagebox?: {
        /** Default titles for messageboxes */
        title?: Record<string, string>;
    };

    /** List of link resolvers to use */
    readonly linkResolvers?: LinkResolver[] | undefined;

    templateData?: Record<string, unknown>;

    /**
     * Callback when content from another document has been included.
     *
     * @internal
     */
    onInclude?(this: void, document: Document): void;
}

/**
 * Markdown renderer.
 *
 * @public
 */
export interface MarkdownRenderer {
    /**
     * Render given markdown content to HTML
     *
     * @param doc - Document metadata.
     * @param content - Markdown content to render.
     * @returns HTML rendered from markdown content.
     */
    render(doc: DocumentPage, content: string): string;
}

/**
 * @public
 */
export function createMarkdownRenderer(
    options: MarkdownOptions,
): MarkdownRenderer {
    const { docs, linkResolvers } = options;
    const env: MarkdownEnv = {
        fileInfo: {
            fullPath: "",
            name: "",
            path: "",
            outputName: false,
        },
        ids: new Set(),
        idDuplicateSuffix: 1,
        currentHeading: 1,
        namedExamples: new Map(),
    };

    let currentDoc: Document | null = null;
    const getCurrentDocument = (): Document => {
        if (!currentDoc) {
            throw new Error(
                "Internal error: getting current document before rendering has started",
            );
        }
        return currentDoc;
    };

    const included = new Map<string, string>();

    /* eslint-disable-next-line sonarjs/disabled-auto-escaping -- this is not rendering user data */
    const md = markdownIt({
        html: true,
    });
    md.use(markdownItDeflist);
    md.use(
        codePreview({
            generateExample: options.generateExample,
            getImportedSource: options.getImportedSource,
        }),
    );
    md.use(headingLevel({ initialLevel: 1 }));
    md.use(
        imageResources({
            addResource: options.addResource,
        }),
    );
    md.use(
        containerRenderer(
            getCurrentDocument,
            docs,
            env,
            included,
            options.handleSoftError,
            {
                messagebox: { title: {}, ...options.messagebox },
            },
        ),
    );
    md.use(
        tabsRenderer(
            getCurrentDocument,
            docs,
            env,
            included,
            options.handleSoftError,
        ),
    );
    md.use(paragraph());
    md.use(table());
    md.use(codeInline());

    return {
        render(doc: DocumentPage, content: string): string {
            currentDoc = doc;
            included.clear();
            included.set(doc.id, doc.id);
            env.fileInfo = doc.fileInfo;
            env.ids = new Set();
            env.idDuplicateSuffix = 1;
            env.includedDocuments = new Set();
            const html = md.render(content, env);
            for (const document of env.includedDocuments) {
                options.onInclude?.(document);
            }
            return processInlineTags(
                inlineTags(linkResolvers ?? [], options.templateData ?? {}),
                doc,
                docs,
                html,
                options.handleSoftError,
            );
        },
    };
}
