import path from "node:path/posix";
import markdownIt, { type Env } from "markdown-it";
import { type DocumentOutline, type DocumentPage } from "../document";
import { parseInfostring } from "../examples/parse-infostring";
import { type ProcessorContext } from "../processor-context";
import {
    type FileMatcher,
    findTag,
    getFingerprint,
    getOutputFilePath,
    hasTag,
    parseImport,
} from "../utils";
import { type Manifest } from "./manifest";

type DocumentPageWithOutput = DocumentPage & {
    fileInfo: { outputName: string };
};
type DocumentPageLike = Pick<
    DocumentPageWithOutput,
    "fileInfo" | "name" | "attributes" | "outline" | "body" | "format"
>;
type ManifestPage = Manifest["pages"][number];
type ManifestOutline = ManifestPage["outline"];
type ManifestExamples = ManifestPage["examples"];
type ManifestResources = ManifestPage["resources"];

interface MarkdownEnv extends Env {
    readonly examples: ManifestExamples;
    readonly resources: ManifestResources;
    readonly exampleFileMatcher: FileMatcher;
    readonly fullPath: string;
}

const md = markdownIt();

md.renderer.rules.fence = (
    tokens,
    idx,
    _options,
    env,
    /* eslint-disable-next-line sonarjs/no-invariant-returns -- function works as intended */
) => {
    const { examples: collected, exampleFileMatcher } = env as MarkdownEnv;
    const { content, info, map } = tokens[idx];
    const { language: rawLanguage, tags } = parseInfostring(info);
    const hashContent = `${String(map?.[0])}:${String(map?.[1])}:${info}:${content}`;
    const fingerprint = getFingerprint(hashContent);
    let extension = undefined;
    let src: string | null = null;
    let language = rawLanguage;

    if (hasTag(tags, "compare")) {
        language = "diff";
    }

    if (language === "import") {
        const parsed = parseImport(content);
        src = exampleFileMatcher(parsed.filename);
        extension = parsed.extension;
    }

    if (hasTag(tags, "hidden")) {
        return "";
    }

    const name = findTag(tags, "name")?.value ?? undefined;

    collected.push({
        name,
        src,
        selector: `#example-${fingerprint}`,
        language: extension ?? language,
        tags,
    });
    return "";
};

md.renderer.rules.image = (tokens, idx, _options, env) => {
    const { resources, fullPath } = env as MarkdownEnv;
    const srcAttr = tokens[idx].attrGet("src");
    if (srcAttr && typeof srcAttr === "string") {
        /* paths are relative to the markdown file, same as when rendering */
        const src = path.join(path.dirname(fullPath), srcAttr);
        if (resources.every((it) => it.src !== src)) {
            resources.push({ src });
        }
    }
    return "";
};

function flattenOutline(outline: DocumentOutline): ManifestOutline {
    return outline.flatMap((entry) => {
        return [
            { heading: entry.title, anchor: entry.anchor },
            ...flattenOutline(entry.subheadings),
        ];
    });
}

function findExamplesAndResources(
    context: Pick<ProcessorContext, "exampleFileMatcher">,
    doc: DocumentPageLike,
): { examples: ManifestExamples; resources: ManifestResources } {
    const { exampleFileMatcher } = context;
    if (doc.format !== "markdown") {
        return { examples: [], resources: [] };
    }
    const examples: ManifestExamples = [];
    const resources: ManifestResources = [];
    md.render(doc.body, {
        exampleFileMatcher,
        examples,
        resources,
        fullPath: doc.fileInfo.fullPath,
    } satisfies MarkdownEnv);
    return { examples, resources };
}

/**
 * @internal
 */
export function manifestPageFromDocument(
    context: Pick<ProcessorContext, "exampleFileMatcher" | "getDependencies">,
    doc: DocumentPageLike,
): ManifestPage {
    const { body, fileInfo, format } = doc;
    const inputs = Array.from(
        context.getDependencies(fileInfo.fullPath),
    ).toSorted((a, b) => a.localeCompare(b));

    const { examples, resources } = findExamplesAndResources(context, doc);
    return {
        path: getOutputFilePath("", fileInfo),
        src: doc.fileInfo.fullPath,
        title: doc.attributes.title ?? doc.name,
        redirect: format === "redirect" ? body : null,
        outline: flattenOutline(doc.outline),
        examples,
        resources,
        inputs,
    };
}
