import fs from "node:fs";
import { version } from "vue";
import { getFingerprint, parseImport } from "../utils";
import { type ExampleOptions } from "./example-options";
import { type ExampleResult } from "./example-result";
import { getExampleName } from "./get-example-name";
import { generateCode as vue3 } from "plugin-vue3";

const vueMajor = Number(version.split(".", 2)[0]) as 2 | 3;

function vueGenerator(): typeof vue3 {
    switch (vueMajor) {
        case 2:
            throw new Error(
                "Vue 2 is no longer supported, upgrade to Vue 3 or downgrade docs-generator",
            );
        case 3:
            return vue3;
    }
}

/**
 * @internal
 */
export function generateExample(options: ExampleOptions): ExampleResult {
    const { language, fileMatcher } = options;

    if (language === "import") {
        const parsed = parseImport(options.source);
        const filename = fileMatcher(parsed.filename, "when importing example");
        const language = parsed.extension;
        const comments = parsed.comments;
        const content = fs.readFileSync(filename, "utf8");
        const example = generateExample({
            ...options,
            source: content,
            language,
            filename,
        });
        return { ...example, comments };
    }

    switch (language) {
        case "vue":
            return generateVueExample(options);
        case "html":
            return generateStaticExample(options);
        default:
            return generateStaticExample(options);
    }
}

function generateVueExample(options: ExampleOptions): ExampleResult {
    const { filename, source, parent, setupPath, tags, page, occurrences } =
        options;
    const fn = vueGenerator();
    const slug = getExampleName(filename);
    const fingerprint = getFingerprint(source);
    const key = `${slug}:${fingerprint}`;
    const occurrence = (occurrences.get(key) ?? 0) + 1;
    occurrences.set(key, occurrence);
    const { markup, sourcecode, output } = fn({
        filename,
        slug,
        fingerprint,
        code: source,
        setupPath,
        page,
        occurrence,
    });
    if (output) {
        return {
            source,
            language: options.language,
            comments: [],
            tags,
            markup,
            output,
            runtime: true,
            task: {
                outputFile: output,
                sourcecode,
                sourceFile: filename,
                parent,
            },
        };
    }
    return {
        source: sourcecode,
        language: "plaintext",
        comments: [],
        tags,
        markup,
        output: null,
        runtime: true,
        task: null,
    };
}

function generateStaticExample(options: ExampleOptions): ExampleResult {
    const { filename, source, language, tags } = options;
    const slug = getExampleName(filename);
    const fingerprint = getFingerprint(source);
    const asset = `${slug}-${fingerprint}.${language}`;
    const runtimeLanguages = ["html"];
    const runtime = runtimeLanguages.includes(language);
    return {
        source,
        language: options.language,
        comments: [],
        tags,
        markup: source,
        output: runtime ? asset : null,
        runtime,
        task: null,
    };
}
