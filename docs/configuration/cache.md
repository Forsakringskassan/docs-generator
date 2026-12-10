---
name: cache
title: Cache
layout: article
---

The generator keeps a cache in the folder set by the `cacheFolder` option (default `temp/docs`).
The cache is persistent between builds, remove the folder to discard it.

The cache stores records.
A file reader gets the cache from the options passed to it, see "Writing a file reader".

Each record is identified by a resource and a property:

- The resource is what the record is about, typically a file.
- The property tells which record to use for the resource.

## Resources

A resource is a string where the prefix tells what kind of resource it is.
Files use the `fs:` prefix followed by the path to the file relative to the working directory, for instance `fs:docs/foo.md`.
Use `fileResource()` to get the resource for a file:

```ts
import { fileResource } from "@forsakringskassan/docs-generator";

/* "fs:docs/foo.md" */
const resource = fileResource("docs/foo.md");
```

Only files are supported as resources.
A record for a resource with another prefix is always considered stale.

## Properties

The properties are declared in the `CacheProperties` interface.
A property has the same type no matter which resource it is stored for and the value must be serializable as JSON.

To store your own data, add a property to the interface:

```ts
declare module "@forsakringskassan/docs-generator" {
    interface CacheProperties {
        /** Number of words in a text file. */
        wordCount: number;
    }
}
```

Prefix the name of the property with the name of your package or project to avoid conflicts with properties added by others.

## Reading and writing

Use `getOrInsertComputed()` to read a record and compute the value only when it is needed:

```ts
import fs from "node:fs/promises";
import { type Cache, fileResource } from "@forsakringskassan/docs-generator";

declare module "@forsakringskassan/docs-generator" {
    interface CacheProperties {
        wordCount: number;
    }
}

/* --- cut above --- */

export async function countWords(
    cache: Cache,
    filePath: string,
): Promise<number> {
    const resource = fileResource(filePath);
    return cache.getOrInsertComputed(resource, "wordCount", async () => {
        const content = await fs.readFile(filePath, "utf8");
        return content.split(/\s+/).length;
    });
}
```

The callback is called when there is no record or when the record is stale.
The result is stored in the cache and returned.

The cache has the following methods for reading and writing:

- `get(resource, key)` returns the value or `undefined` if there is no record or the record is stale.
- `set(resource, key, value)` stores a value, replacing any previous record.
- `getOrInsert(resource, key, value)` returns the value from the cache or stores and returns the given value.
- `getOrInsertComputed(resource, key, compute)` returns the value from the cache or stores and returns the result of the callback.

## Stale records

A record is stale when the file was modified after the record was stored.
A record for a file which does not exist is always stale.

## Dependencies

The `dependencies` property holds the resources required to build a resource.
Set it when the result depends on more than the file itself:

```ts
import { type Cache, fileResource } from "@forsakringskassan/docs-generator";

declare module "@forsakringskassan/docs-generator" {
    interface CacheProperties {
        wordCount: number;
    }
}

/* --- cut above --- */

export async function example(cache: Cache): Promise<void> {
    const resource = fileResource("docs/foo.txt");
    const glossary = fileResource("docs/glossary.txt");

    await cache.set(resource, "dependencies", [glossary]);

    /* stale if either `docs/foo.txt` or `docs/glossary.txt` was modified */
    const wordCount = await cache.get(resource, "wordCount", { deep: true });

    /* the resources to build again when `docs/glossary.txt` is modified */
    const dependents = await cache.getDependents(glossary, {
        recursive: true,
    });

    console.log(wordCount, dependents);
}
```

With the `deep` option a record is also stale when any of the dependencies of the resource was modified, including the dependencies of each dependency.
All methods for reading takes the `deep` option.

Use `getDependencies(resource)` to get the resources a resource depends on and `getDependents(resource)` to get the resources depending on a resource.
Both return only direct dependencies unless the `recursive` option is set.
