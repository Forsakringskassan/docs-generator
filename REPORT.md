# Finding example dependencies for `extractMarkdownProcessor()`: comparing approaches

Date: 2026-12-09 (updated the same day with two TypeScript 7.1 approaches and a TypeScript compatibility analysis). Repo: `@forsakringskassan/docs-generator` 3.30.0. Consumer used for benchmarks: `Forsakringskassan/designsystem` @ `a88fdcd6d4d` (298 documents, 359 examples).

## Background

`extractMarkdownProcessor()` copied only each example's own file, so extracted examples that import other files were broken. Each example in the `Manifest` now has a `files` property: the example file plus every local file it imports, directly or indirectly. The compile worker returns these files. The branch `test/extract-md-example-dependencies` adds 17 integration cases in `tests/extract-md`, one folder per case, plus a snapshot of the whole output tree.

### Shared changes (branch `feat/example-dependencies`)

These are the same for every approach:

- `Manifest` examples get `files: string[]`: paths relative to the project root, in the same format as `src`. The list is empty for inline examples.
- `src/examples/find-dependencies.ts` exports `findDependencies(task, { metafile })`. This is the only function an approach replaces. It runs in the compile worker, and the worker returns its result as `inputs`.
- `render()` passes the worker results to the `nunjucks-renderer` processor, which stores them in a new state (`exampleDependenciesState`).
- `manifestProcessor` now runs **after** `nunjucks-renderer`, so the written manifest JSON also contains `files`. Consequence: in CI, a stale `docs-manifest.md` is now reported after rendering instead of before.
- `extractMarkdownProcessor` copies `example.files`.
- The parser-based approaches share an intermediate branch, `feat/example-dependencies-walker`. It contains a graph walker (121 lines: breadth-first walk, `.vue` script extraction with `vue/compiler-sfc`) and a small hand-written resolver for relative imports (52 lines: tries extensions and maps `.js` to `.ts`).

All branches pass `tsc`, eslint and the existing unit tests. The other integration suites (`base`, `empty`, `minimal`, `navigation`, `relative-import`, `tabs`) pass with the shared changes.

## Method

- Sandbox: `/home/ext/workspace/forsakringskassan/docs-generator-sandbox`, a clone of designsystem with `npm install` and `npm run build`. Each variant was built with `npm run build`, packed with `npm pack` and installed with `npm install --no-save <tgz>`.
- `bench.sh`: one warm-up run (discarded) followed by 5 timed runs of `node generate-docs.mts`. Note that the entry file is `.mts`, not `.mjs`.
- **A clean cache needs more than removing `temp/docs`.** `Generator._prepareFolders()` rebuilds `temp/docs` from the previous `public/`, so with only `temp/docs` removed every example is still a cache hit. The first measurements were warm because of this and are kept in `results/summary.md` marked INVALID. The final runs remove `temp/docs`, `public/` and `docs/dist` before every run; see finding 2 for why `docs/dist` matters.
- The baseline is the published 3.30.0. It was measured at the start (17 482 ms) and again at the end (17 740 ms), a drift of +1.5%. Overhead below is computed against the mean of the two, **17 611 ms**. Differences of about ±1.5% are noise.
- Tests: the 17 dependency cases in `tests/extract-md`, built from a clean cache. The tree snapshot fails whenever any case fails, so it is not counted separately.
- Raw data: `results/<label>.json` (timings), `results/<label>-tests.txt|json`, `results/<label>-files.txt` (copied files) and `results/<label>-notes.md`.

Scoring, from 1 to 5:

- **Performance:** 5 for less than 5% overhead, 4 for less than 10%, 3 for less than 25%, 2 for less than 50%, 1 for 50% or more.
- **Maintainability:** code size, amount of hand-written logic, number and kind of dependencies, and reliance on internals or obscure APIs.
- **Tests:** the number of the 17 cases that pass.
- **TypeScript compatibility:** whether the approach works for consumers on TypeScript 6 or older (the classic API) *and* on TypeScript 7.1 (the new native API) at the same time. See [TypeScript compatibility](#typescript-compatibility).

## Baseline

| | min | max | avg |
|---|---|---|---|
| baseline (published 3.30.0, start) | 17 330 ms | 17 663 ms | 17 482 ms |
| baseline-end (published 3.30.0, end) | 17 556 ms | 17 916 ms | 17 740 ms |
| baseline-end2 (published 3.30.0, after the TS 7.1 runs) | 17 405 ms | 17 729 ms | 17 576 ms |
| base branch (shared changes, `files = [src]`) | 17 505 ms | 17 885 ms | 17 609 ms¹ |

¹ Measured before `docs/dist` was also removed between runs. It is still the same as the baseline, so the shared changes cost nothing measurable.

The third baseline (17 576 ms) agrees with the 17 611 ms reference, so the TypeScript 7.1 numbers are compared against the same reference.

The baseline copies 652 files into `docs/dist/files`.

## Approaches

### 1. esbuild (metafile import graph) – `feat/example-dependencies-esbuild`

**How it works.** esbuild already builds the example and produces a metafile. The approach walks the import graph in `metafile.inputs[*].imports`, starting from the virtual entry. The example code is inlined into that entry, so the example file itself never appears as a module.

The walk:

- passes through the Vue plugin's `sfc-script:` and `sfc-template:` namespaces, keeping only real files;
- skips imports of packages (bare specifiers) and the absolute `setupPath` import that the generator injects into the entry.

No plugin was needed, because the metafile already contains every edge esbuild sees. A plugin couldn't see more: esbuild removes type-only imports before resolving them, and `esbuild-plugin-vue3` reads the types used by `defineProps<T>` through `typescript.sys`, outside esbuild.

**Metrics.**

- Time: 17 299 / 17 564 / **17 417 ms** (min/max/avg), which is −1.1% (noise; the metafile already exists).
- Copies 775 files in designsystem.

**Failing tests (4):** `type-only`, `transitive-type-only`, `vue-type-only`, `vue-typed-props`.

**Notes.** esbuild drops unused re-exports, so it copies fewer files from barrel files. In designsystem, the barrel `packages/vue/src/components/index.ts` re-exports every component; the extracted copy of that barrel would point at files that weren't copied, and `tsc` would fail on it.

**TypeScript compatibility: works with both.** esbuild strips TypeScript itself and doesn't use the `typescript` package.

**Scores.**

- Maintainability **3**: about 60 lines and no dependencies, but the code relies on three internal details: the name of the `virtual-entry:` namespace, the setup import being absolute, and the plugin's internal edges using absolute `original` paths.
- Performance **5**.
- Tests **13/17**.

**Assessment.** Fast and free, but it cannot find type-only imports. Those are a core requirement, because consumers type-check the extracted examples. Fixing it would mean adding a parser, which turns it into one of the approaches below.

### 2. babel – `feat/example-dependencies-babel`

**How it works.** The shared walker plus `@babel/parser` (with the `typescript` and `jsx` plugins) and `@babel/traverse`. The visitors cover:

- `ImportDeclaration`, `ExportAllDeclaration` and `ExportNamedDeclaration`;
- `ImportExpression` (dynamic imports);
- `TSImportType` and `TSExternalModuleReference` (`import("x")` in types, and `import x = require("x")`).

**Metrics.**

- Time: 18 473 / 18 883 / **18 604 ms**, which is **+5.6%**.
- Copies 1 062 files.

**Failing tests:** none.

**Notes.** No new dependencies: `@babel/parser` and `@babel/traverse` are already runtime dependencies, and the code uses the same `traverse.default` interop workaround as `find-translations.ts`. The code is about 70 lines, plus the shared walker and resolver.

**TypeScript compatibility: works with both.** Babel has its own TypeScript parser and doesn't use the `typescript` package. New syntax arrives through Babel updates, independent of which TypeScript the consumer has.

**Scores.**

- Maintainability **4**: the AST is well known and the parser is already in use in this repo. New TypeScript syntax arrives through Babel updates. The hand-written resolver is the weakest part.
- Performance **4** (borderline 5).
- Tests **17/17**.

**Assessment.** Correct and easy to read, adds no dependencies, and costs about 1 second on a 17.6-second build.

### 3. espree – `feat/example-dependencies-espree`

**How it works.** espree cannot parse TypeScript. Each script is therefore first converted to JavaScript with `esbuild.transformSync` (with `verbatimModuleSyntax`, so unused value imports are kept) and then parsed with `espree`. The AST is walked with `eslint-visitor-keys`.

**Metrics.**

- Time: 19 145 / 19 440 / **19 273 ms**, which is **+9.4%**, the slowest of the parser approaches.
- Copies 1 062 files. In designsystem, the files behind type-only imports are also reached through value imports.

**Failing tests (4):** `type-only`, `transitive-type-only`, `vue-type-only`, `vue-typed-props`. The conversion to JavaScript always removes `import type`, so these cases cannot be fixed with this approach.

**Notes.** Adds two dependencies, `espree` and `eslint-visitor-keys` (pure JavaScript, bundled). About 75 lines.

**TypeScript compatibility: works with both.** It uses esbuild, not the `typescript` package.

**Scores.**

- Maintainability **2**: two tools chained together (esbuild, then espree), and a known blind spot that is built into the design.
- Performance **4**.
- Tests **13/17**.

**Assessment.** Not suitable. It costs more than babel and finds less.

### 4. TypeScript API, classic (TS 6) – `feat/example-dependencies-typescript`

**How it works.** The shared walker plus `ts.preProcessFile(code, true, true).importedFiles`, which is a lexical pre-scan, not a full parse. Imports are resolved with `ts.resolveModuleName()` (bundler resolution), falling back to the hand-written resolver for `.vue` and `.css` files, which TypeScript doesn't resolve.

**Metrics.**

- Time: 17 842 / 18 034 / **17 896 ms**, which is **+1.6%**.
- Copies 1 062 files.

**Failing tests:** none.

**Notes.**

- About 55 lines and nothing new in `package.json`.
- It depends on the consumer having `typescript` installed. That is already an undeclared requirement today, because the bundled `esbuild-plugin-vue3` uses `typescript.sys`.
- `preProcessFile` is a rarely used and lightly documented API.
- TypeScript 7 (the native Go port; `@typescript/native` is already a devDependency here) does not ship the classic JavaScript compiler API. This was confirmed while testing 7.1: in TS 7.0 and 7.1, `import ts from "typescript"` returns only `{ version, versionMajorMinor }`.

**TypeScript compatibility: TypeScript 6 or older only.** It breaks with any TypeScript 7 (7.0 or 7.1) as the consumer's `typescript`. See 4b and 4c for the 7.1 API and for supporting both.

**Scores.**

- Maintainability **3**: small and fast, but tied to an API that TS 7 doesn't have, and it still needs the hand-written resolver for `.vue` and `.css`.
- Performance **5**.
- Tests **17/17**.

**Assessment.** Technically strong, but it stops working as soon as consumers move to TypeScript 7.

### 4b. TypeScript 7.1 API (release candidate) – `feat/example-dependencies-typescript7`

**How it works.** TypeScript 7.1 (`7.1.1-rc`, the npm `rc` tag from 2026-12-04) has a new API for the native compiler, under subpath exports such as `typescript/sync`, `typescript/async` and `typescript/ast`. Its main export contains only the version.

- `new API()` starts the native `tsc` binary as a child process and talks to it over synchronous IPC. One process is started lazily per worker and reused for every example.
- Imports: `api.createSourceFile(filename, code, { scriptKind }).sourceFile.imports` gives the string-literal nodes the compiler collects. That covers static and type-only imports, re-exports, side-effect imports, dynamic `import()`, `import()` types and `import x = require()`. A quick test showed no false positives from comments or strings.
- Resolution: `api.createModuleResolver({ module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler, ... }).resolveModuleName(specifier, directory)`. It handles `.js`→`.ts` and `.json`, but not `.vue` or `.css`, so the hand-written resolver is still the fallback.
- The compiler options must be the exported enum values. tsconfig strings fail with "json: cannot unmarshal JSON string into Go core.ModuleKind".

**Packaging for the experiment.** designsystem uses TypeScript 6, so docs-generator ships TS 7.1 itself as an aliased dependency, `typescript7: npm:typescript@7.1.1-rc`. It must be in `externalDependencies` and in the build externals, because the native binary is spawned and can't be bundled. That adds 35 MB for the package plus 27 MB for the platform binary to every consumer install. The alternative is a peer dependency on `typescript >= 7.1`, which only works once consumers (and docs-generator itself, see finding 8) are on TS 7.1.

**Metrics.**

- Time: 18 427 / 18 774 / **18 597 ms**, which is **+5.6%**. Every file and import is an IPC round-trip, so it is slower than the classic `preProcessFile` (+1.6%) but in the same range as babel.
- Copies 1 062 files. No compiler processes were left behind and the build exits normally.

**Failing tests:** none.

**Notes.** About 100 lines plus the shared walker. The API is a release candidate: names and options may still change before 7.1 is final. It is also the API TypeScript will support going forward, unlike the classic one.

**TypeScript compatibility.** The API itself is 7.1 or later only (7.0 has a different, `unstable/` API, see below). As built here, docs-generator brings its own TypeScript 7.1, so it works for consumers on either version. The price is the install size, and two TypeScript compilers in consumers that also use TS 6.

**Scores.**

- Maintainability **3**: the official API going forward, and it finds imports the most precisely of all the approaches. Points lost for a release-candidate API, an IPC process to manage, a 62 MB native dependency (or a hard `typescript >= 7.1` requirement), and the hand-written resolver is still needed for `.vue` and `.css`.
- Performance **4** (+5.6%).
- Tests **17/17**.

**Assessment.** Works well and is the most future-proof of the TypeScript options. It's only worth it if docs-generator wants to depend on TypeScript anyway; babel gives the same result without the size or the dependency on a release candidate.

### 4c. TypeScript 6 and 7.1 at the same time – `feat/example-dependencies-typescript-dual`

**How it works.** `typescript-compat.ts` loads the **consumer's** `typescript` at runtime. The module names are variables, so the bundler leaves the imports alone. It then picks an adapter:

- if `ts.preProcessFile` exists (TS 6 or older), the classic adapter from approach 4;
- otherwise, if `typescript/sync` and `typescript/ast/is` can be imported (TS 7.1 or later), the native adapter from approach 4b;
- otherwise it throws "requires TypeScript <= 6 or >= 7.1". This covers TS 7.0, whose API is under `typescript/unstable/sync`.

Types for the 7.1 API come from a dev-only alias (`typescript7`), so nothing extra is shipped. A new spec runs all 17 fixture cases through **both** adapters (34 tests, all pass), so both code paths are covered in CI without a version matrix.

**Metrics.**

- Time: 18 082 / 18 540 / **18 255 ms**, which is **+3.7%**. designsystem has TS 6, so this measures the classic path plus the runtime detection. The native path's cost was measured in 4b (+5.6%).
- Copies 1 062 files.

**Failing tests:** none.

**Notes.**

- 187 lines of source plus a 71-line spec, against about 55 lines for the classic adapter alone.
- The native path can't be tested end-to-end in a real consumer yet: with TS 7.1 as the consumer's `typescript`, docs-generator fails before this code runs (finding 8).

**TypeScript compatibility: works with both** (6 or older, and 7.1 or later), but not with 7.0.x.

**Scores.**

- Maintainability **3**: two code paths to maintain and test, and the 7.1 path rests on a release-candidate API. Straightforward to simplify later: once TS 6 support is dropped, the classic adapter and the detection are deleted.
- Performance **5** on TS 6 (+3.7%); about +5.6% expected on 7.1.
- Tests **17/17**, on both adapters.

**Assessment.** It works and shows the effort of staying compatible is modest (see [TypeScript compatibility](#typescript-compatibility)). It only makes sense if a TypeScript-based approach is chosen.

### 5. Custom scanner – `feat/example-dependencies-custom`

**How it works.** The shared walker plus a hand-written character scanner that removes comments while leaving string literals intact, followed by three regular expressions: `from "x"`, `import "x"`, and `import("x")` / `require("x")`.

**Metrics.**

- Time: 16 906 / 17 860 / **17 289 ms**, which is −1.8% (noise).
- Copies 1 062 files.

**Failing tests:** none.

**Notes.**

- No dependencies; about 75 lines.
- **TypeScript compatibility: works with both.** It doesn't use the `typescript` package.
- The first version, with one precise regular expression per statement form, was rejected by the repo's own lint rules: `sonarjs/regex-complexity` (complexity 35 and 44, the limit is 20) and `regexp/no-super-linear-backtracking` (a ReDoS risk).
- Known gaps, not covered by tests: text such as `from "./x"` inside a string literal is matched; regex literals and `${}` template expressions can confuse the comment scanner; new syntax (import attributes, `import defer`/`import source`) needs manual updates.

**Scores.**

- Maintainability **2**: it is exactly the kind of hand-written solution we said we want to avoid, and it fails silently on edge cases.
- Performance **5**.
- Tests **17/17**.

**Assessment.** Passes the tests, but it is the least trustworthy for code nobody tested.

### 6. oxc (own pick) – `feat/example-dependencies-oxc`

**How it works.** The shared walker plus `oxc-parser`'s `parseSync().module`. That is an ESM module record (static imports, re-exports and dynamic import spans) handed out directly, so no AST walking is needed. Imports are resolved with `oxc-resolver` (`extensions` including `.vue` and `.json`; `extensionAlias` mapping `.js` to `.ts`), which replaces the hand-written resolver.

**Metrics.**

- Time: 17 694 / 17 836 / **17 757 ms**, which is **+0.8%** (within noise).
- Copies 1 062 files.

**Failing tests:** none.

**Notes.**

- Adds `oxc-parser@0.161.0` and `oxc-resolver@11.25.0`. These are the newest versions allowed by the 3-day minimum release age; 0.162.0 was too new.
- Both are native (napi-rs) packages with per-platform binary packages, so they cannot be bundled. They must be in `externalDependencies` and add about 9 MB to every consumer install. A WASM fallback exists.
- `oxc-parser` is pre-1.0 and releases weekly, so expect frequent Renovate updates and possible API changes.
- **TypeScript compatibility: works with both.** oxc has its own TypeScript parser and resolver and doesn't use the `typescript` package.
- The module record does not include `import("x")` in type positions. That isn't covered by the tests and is rare.
- About 75 lines.

**Scores.**

- Maintainability **4**: a purpose-built API and a real resolver mean the least custom logic of all the full-coverage approaches. Points are lost for native binaries and a pre-1.0 API.
- Performance **5**.
- Tests **17/17**.

**Assessment.** The fastest correct solution, and it removes the hand-written resolver. The cost is native dependencies in a published package.

### 7. dependency-tree (own pick, the engine behind madge) – `feat/example-dependencies-dependency-tree` and `-dependency-tree-cached`

**How it works.** `dependencyTree.toList()` (precinct and filing-cabinet) with `skipTypeImports: false` and a `node_modules` filter. The library does the walking and resolving itself, so the shared walker isn't used. A second variant (`-cached`) uses the tree form with a `visited` cache shared by every example in the worker. (The list form can't share its cache: a file that has already been visited is left out of the next example's list.)

**Metrics.**

- Uncached: 100 963 / 101 929 / **101 419 ms**, which is **+476% (5.8×)**. Every example re-parses and re-resolves the whole graph, including the barrel files.
- Cached: 18 919 / 19 142 / **19 039 ms**, which is **+8.1%**.
- Both copy 773 files.

**Failing tests (1):** `js-extension`.

**Notes.**

- Without a `tsConfig` option, every `.vue` example crashed. filing-cabinet parses the entire SFC as JavaScript to detect its module type. Passing a `tsConfig` object avoids that for most imports.
- `import "./x.js"` from a `.vue` file still crashes (a library bug). The implementation catches the error and falls back to only the example file.
- **TypeScript compatibility: works with both,** but only because it installs its own nested `typescript@^6` (and `@typescript-eslint/typescript-estree`), separate from the consumer's.
- In designsystem the same problem happens somewhere under the `components` barrel: one file that can't be parsed throws for the whole example. The result is **298 files missing** compared with the other parsers.
- It **leaks 9 workspace-package files** (`packages/*/dist/*.d.ts`), because symlinked workspace packages resolve to paths outside `node_modules`.
- It cannot be bundled (one of its dependencies expects a Babel 7 `@babel/parser` default export) and brings about 30 transitive packages, including its own copies of `typescript` and Babel 7.
- Smallest amount of own code (27 lines, 40 with the cache).

**Scores.**

- Maintainability **2**: very little code, but fragile around Vue, fails silently and is a heavy dependency.
- Performance **1** uncached, **4** cached.
- Tests **16/17**.

**Assessment.** An off-the-shelf tool is attractive in principle, but this one doesn't handle Vue projects reliably and loses files silently in a real project. Not recommended.

### Considered but not built

- **es-module-lexer:** cannot parse TypeScript. Removing the types first drops type-only imports, the same problem as espree.
- **rollup or vite:** a second bundler on top of esbuild, and it would also remove type imports.
- **`@vue/language-core` or vue-tsc:** very heavy.
- **`compileScript().imports` from `vue/compiler-sfc`:** works for `.vue` files only, so it can't stand alone.

## TypeScript compatibility

The question: can an approach support consumers on TypeScript 6 or older **and** on TypeScript 7.1 at the same time, and what would it take?

What each TypeScript version offers:

| Consumer's TypeScript | `import ts from "typescript"` | New native API |
|---|---|---|
| 6.x or older | the classic API (`preProcessFile`, `resolveModuleName`, `sys`, ...) | none |
| 7.0.x (current npm `latest`) | only `{ version, versionMajorMinor }` | `typescript/unstable/sync` (marked unstable) |
| 7.1 RC | only `{ version, versionMajorMinor }` | `typescript/sync`, `typescript/ast`, ... |

Per approach:

| Approach | TS ≤ 6 | TS 7.1 | Both at once? | Extra effort for both |
|---|---|---|---|---|
| esbuild | ✓ | ✓ | yes | none, no `typescript` dependency |
| babel | ✓ | ✓ | yes | none, own parser |
| espree | ✓ | ✓ | yes | none, uses esbuild |
| typescript (classic) | ✓ | ✗ | no | the dual adapter (4c) |
| typescript7 (7.1 API) | ✓¹ | ✓ | yes¹ | none, but ships its own TS 7.1 (62 MB) |
| typescript-dual | ✓ | ✓ | yes | already done: about 130 extra lines plus a spec |
| custom | ✓ | ✓ | yes | none |
| oxc | ✓ | ✓ | yes | none, own parser and resolver |
| dependency-tree | ✓² | ✓² | yes² | none, ships its own nested TS 6 |

¹ Only because docs-generator brings its own TypeScript 7.1. With a peer dependency it would be 7.1 or later only.
² Only because it installs its own nested `typescript@^6`.

**Effort to support both TypeScript APIs** (applies only to the TypeScript-based approaches; the other approaches are compatible with no extra work):

- **Code.** Measured in the dual prototype: 187 lines of source against about 55 for the classic adapter alone (an adapter interface, two implementations and runtime detection), plus a 71-line spec. Roughly half a day to a day of work including tests. Most of that is already done on the branch.
- **Testing.** Cheap: a dev-only alias (`typescript7`) lets one spec run both adapters in the normal unit tests, with no CI version matrix. End-to-end coverage of the 7.1 path in a real consumer isn't possible until finding 8 is fixed.
- **Ongoing.** Two code paths to keep in step. Changes to the release-candidate API before 7.1 is final need tracking. TS 7.0.x needs a third adapter for `typescript/unstable/sync` (estimated about 30 lines if it matches 7.1) or is left unsupported, as now. When TS 6 support is dropped, the classic adapter and the detection go away and only the 7.1 adapter remains.
- **Biggest cost isn't in this feature.** Supporting consumers on TS 7 needs docs-generator's Vue compilation fixed first (finding 8), regardless of which approach is chosen here.

## Summary

Overhead is measured against the mean baseline of 17 611 ms; about ±1.5% is noise. Files copied: the baseline copies 652.

| Approach | avg (ms) | overhead | files | new deps | TS ≤ 6 and 7.1 | maint. | perf. | tests |
|---|---|---|---|---|---|---|---|---|
| esbuild | 17 417 | −1.1% | 775 | none | yes | 3 | 5 | 13 |
| **babel** | 18 604 | +5.6% | 1 062 | none | yes | **4** | 4 | **17** |
| espree | 19 273 | +9.4% | 1 062 | espree, eslint-visitor-keys | yes | 2 | 4 | 13 |
| typescript (classic) | 17 896 | +1.6% | 1 062 | none (implicit `typescript` peer) | **no**, ≤ 6 only | 3 | 5 | **17** |
| typescript7 (7.1 API) | 18 597 | +5.6% | 1 062 | `typescript7` alias (7.1 RC, 62 MB native) | yes (bundles own TS 7.1) | 3 | 4 | **17** |
| typescript-dual | 18 255 | +3.7% | 1 062 | none (implicit `typescript` peer) | yes, not 7.0 | 3 | 5 | **17** |
| custom | 17 289 | −1.8% | 1 062 | none | yes | 2 | 5 | **17** |
| **oxc** | 17 757 | +0.8% | 1 062 | oxc-parser, oxc-resolver (native) | yes | **4** | 5 | **17** |
| dependency-tree | 101 419 | +476% | 773 | dependency-tree (+~30) | yes (own nested TS 6) | 2 | 1 | 16 |
| dependency-tree (cached) | 19 039 | +8.1% | 773 | dependency-tree (+~30) | yes (own nested TS 6) | 2 | 4 | 16 |

Every approach stays well under the 2× budget except uncached dependency-tree. All six approaches that pass every test produce the same 1 062 files in designsystem, which suggests the set is right.

## Recommendation

**Use babel.**

- It passes every test.
- It adds **no dependencies**: `@babel/parser` and `@babel/traverse` already ship with docs-generator.
- It is built on the most widely known JavaScript/TypeScript AST and is the easiest to read.
- Its cost (+5.6%, about 1 second on designsystem) is well inside the budget.
- Nothing ties it to the TypeScript 7 transition: it works for consumers on TS 6 and TS 7.1 with no extra code.

**Runner-up: oxc.** Choose it if build time matters more than install footprint. It is the fastest correct solution and replaces the hand-written resolver with a real one. The price is two native, pre-1.0 dependencies in a published package. **A useful middle ground:** babel for parsing plus `oxc-resolver` for resolution only, which removes the hand-written resolver (the weakest shared part) without adding a native parser.

**If a TypeScript-based approach is preferred:** use the dual adapter (4c). It costs about 130 extra lines and covers TS 6 and TS 7.1 consumers. The 7.1-only version (4b) is the long-term shape once TS 6 is dropped. Shipping TS 7.1 inside docs-generator just for this isn't worth 62 MB per install when babel gives the same result.

Not recommended:

- **typescript (classic):** fast and complete, but it breaks for any consumer on TypeScript 7.
- **custom:** hand-written and fragile.
- **esbuild and espree:** both miss type-only imports, by design.
- **dependency-tree:** fragile with Vue, loses files silently, and is slow without a cache.

## Findings that apply to every approach

1. **The cache:** cached examples are not recompiled, so their `files` fall back to just the example file. This is out of scope here and will be handled separately. Related: removing `temp/docs` does not clear the cache, because it is rebuilt from `public/`.
2. **A stale extract output breaks the next build.** designsystem examples import component sources directly (for example `../FModal.vue`), so a correct solution copies them into `docs/dist/files`. On the next `generate-docs` run, the source-url matcher (`**/*`) finds `FIcon.vue` twice and the build fails. `extractMarkdownProcessor` only clears its folder when it runs, which is too late. Possible fixes: clear the extract output folder (or exclude it from file matching) before reading source files, or document that consumers must exclude it.
3. **The extracted package grows from 652 to 1 062 files in designsystem** (+410, mostly `packages/vue/src` components reached through barrel files). That is correct for type-checking, but worth a conscious decision.
4. **Workspace packages:** bare imports can resolve through workspace symlinks to paths outside `node_modules`. Only relative imports should be treated as example dependencies; every approach except dependency-tree does this.
5. **Inline examples** get `files: []`. A relative import inside an inline example is not covered.
6. **Cost for other consumers:** dependency detection always runs in the worker. It could be limited to builds that use `extractMarkdownProcessor`.
7. **CI behaviour:** `manifestProcessor` now runs after rendering, so in CI a stale `docs-manifest.md` is reported later than before.
8. **docs-generator doesn't work for consumers on TypeScript 7 today.** With TS 7.1 RC as designsystem's `typescript`, even the published 3.30.0 fails: `Cannot read properties of undefined (reading 'apply')` [plugin vue], plus failed `.vue` resolution. The bundled `esbuild-plugin-vue3` passes `typescript.sys` (from the consumer's `typescript`) to `compileScript`, and TS 7 has no `sys`. This is unrelated to dependency detection, but it caps how much TS 7 compatibility any approach here can deliver. Log: `results/ts71-consumer-published-3.30.0.log`.

## Branches

| Branch | Parent | Commit |
|---|---|---|
| `feat/example-dependencies` | `test/extract-md-example-dependencies` | `424da2af905` |
| `feat/example-dependencies-walker` | base | `f7d5660e9cb` |
| `feat/example-dependencies-esbuild` | base | `dd899c0628e` |
| `feat/example-dependencies-babel` | walker | `8b8c8b44ec8` |
| `feat/example-dependencies-espree` | walker | `e67c52f0f23` |
| `feat/example-dependencies-typescript` | walker | `a0c352c3872` |
| `feat/example-dependencies-typescript7` | walker | `77f71f29194` |
| `feat/example-dependencies-typescript-dual` | walker | `ae5ab6a603b` |
| `feat/example-dependencies-custom` | walker | `bbfdd2509eb` |
| `feat/example-dependencies-oxc` | walker | `a1093c9373b` |
| `feat/example-dependencies-dependency-tree` | base | `ad5b77a53c0` |
| `feat/example-dependencies-dependency-tree-cached` | dependency-tree | `cb53eb88b98` |
