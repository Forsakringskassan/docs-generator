---
title: Command line interface
layout: article
---

The `fk-docs-generator` command line tool builds the documentation from a configuration file, so you do not need to write your own build script.

```text nolint
Usage: fk-docs-generator [options] <command>

Commands:
  build                 Build documentation.

Options:
  -c, --config <file>   Use an alternative configuration file
                        (default: docs.config.{js,cjs,mjs,ts,cts,mts}).
  -h, --help            Show this help.
  -v, --version         Show version.
```

## Configuration file

The configuration file must default export a `Generator` instance:

```ts nocompile
// docs.config.mts
import {
    Generator,
    frontMatterFileReader,
} from "@forsakringskassan/docs-generator";

const docs = new Generator(import.meta.dirname, {
    site: {
        name: "My Awesome Site",
    },
    outputFolder: "./public",
    sourceFiles: [
        {
            include: "docs/**/*.md",
            basePath: "./docs/",
            fileReader: frontMatterFileReader,
        },
    ],
});

docs.compileStyle("main", "./docs/src/main.scss", {
    appendTo: "head",
});

export default docs;
```

By default the tool looks for one of the following files in the current working directory:

- `docs.config.js`
- `docs.config.cjs`
- `docs.config.mjs`
- `docs.config.ts`
- `docs.config.cts`
- `docs.config.mts`

It is an error if more than one of these files exists.

Use `--config` (or `-c`) to load another file instead:

```bash
fk-docs-generator build --config path/to/my-config.mjs
```

The configuration file is loaded with `import()`.
TypeScript configuration files rely on the native type stripping in Node.js: only erasable TypeScript syntax can be used (no enums, namespaces, parameter properties, etc.), and relative imports must include the file extension.

## Commands

### `build`

Builds the documentation by calling `build()` on the configured `Generator`.

The exit code is `0` if the build succeeds and non-zero if it fails. If it fails, the error is printed to stderr.

Typical usage in `package.json`:

```json
{
    "scripts": {
        "build:docs": "fk-docs-generator build"
    }
}
```
