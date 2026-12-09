---
title: Writing a file reader
layout: article
---

A file reader loads a source file and returns an array of documents for the generator to process.
It receives the matched `filePath` and the optional `basePath` from the source configuration.
A reader can return zero, one, or several documents for each file.

## Implement a reader

```ts
import { type Cache, type Document } from "@forsakringskassan/docs-generator";

export interface FileReaderOptions {
    readonly cache: Cache;
}

export type FileReader = (
    filePath: string,
    basePath?: string,
) =>
    Promise<Document[]> | ((options: FileReaderOptions) => Promise<Document[]>);
```

The `FileReader` type supports two return values:

- `Promise<Document[]>` for readers that do not need file reader options.
- `(options) => Promise<Document[]>` for readers that need to read file reader options before reading the file.

A factory is a function accepting `FileReaderOptions` and returning a promise of documents.
The generator calls the reader with `(filePath, basePath)`, then invokes the returned factory with options.

The following reader treats `.txt` files as Markdown and returns a page for each file:

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { type DocumentPage } from "@forsakringskassan/docs-generator";

export async function customFileReader(
    filePath: string,
    basePath = ".",
): Promise<DocumentPage[]> {
    const body = await fs.readFile(filePath, "utf8");
    const { dir, name } = path.parse(path.relative(basePath, filePath));

    return [
        {
            kind: "page",
            id: `text:${filePath.replaceAll("\\", "/")}`,
            name,
            alias: [],
            visible: true,
            attributes: {
                title: name,
                search: { terms: [] },
                sortorder: Infinity,
                redirectFrom: [],
            },
            body,
            outline: [],
            format: "markdown",
            tags: [],
            template: "default",
            fileInfo: {
                path: dir ? `./${dir.replaceAll("\\", "/")}` : ".",
                name,
                fullPath: filePath.replaceAll("\\", "/"),
                outputName: `${name}.html`,
            },
        },
    ];
}
```

`id` must uniquely identify the document, and `fileInfo` determines its output location relative to `basePath`.
This example leaves `outline` empty, so it does not provide a table of contents.
Let read and parse errors propagate so generation fails rather than silently omitting a document.

## Use the cache

The options passed to the factory holds the {@link cache cache} of the generator.
Use it to store the result of expensive operations between builds:

```ts
import fs from "node:fs/promises";
import {
    type Document,
    type FileReaderOptions,
    fileResource,
} from "@forsakringskassan/docs-generator";

declare module "@forsakringskassan/docs-generator" {
    interface CacheProperties {
        wordCount: number;
    }
}

declare function createDocuments(
    filePath: string,
    wordCount: number,
): Document[];

/* --- cut above --- */

export function customFileReader(
    filePath: string,
): (options: FileReaderOptions) => Promise<Document[]> {
    return async ({ cache }) => {
        const resource = fileResource(filePath);
        const wordCount = await cache.getOrInsertComputed(
            resource,
            "wordCount",
            async () => {
                const content = await fs.readFile(filePath, "utf8");
                return content.split(/\s+/).length;
            },
        );
        return createDocuments(filePath, wordCount);
    };
}
```

## Register the reader

Assign the reader function to `sourceFiles[].fileReader`; do not invoke it in the configuration:

```ts nocompile
import { Generator } from "@forsakringskassan/docs-generator";
import { customFileReader } from "./custom-file-reader";

const generator = new Generator(import.meta.dirname, {
    site: {
        name: "My documentation",
    },
    sourceFiles: [
        {
            include: "docs/**/*.txt",
            basePath: "docs",
            fileReader: customFileReader,
        },
    ],
});

await generator.build();
```

The generator resolves the documents before applying a source's `filter` and then its `transform`.
Files may be read concurrently, so keep per-file data local to each invocation.
For changes that only modify an already parsed document, a source `transform` can be used instead of a custom reader.

```ts
import {
    type SourceFiles,
    frontMatterFileReader,
} from "@forsakringskassan/docs-generator";

/* --- cut above --- */

const sourceFiles: SourceFiles[] = [
    {
        include: ["docs/**/*.md"],
        fileReader: frontMatterFileReader,
        transform(doc) {
            doc.name = `Transformed name "${doc.name}"`;
            return doc;
        },
    },
];
```

::: warning

Direct calls to file readers (including wrapping them in custom readers) are not supported.
To modify the documents a reader produces, use `SourceFiles.transform`.
Return the modified document from transform.

:::
