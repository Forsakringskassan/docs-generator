---
title: Font
layout: article
---

The generated site includes [Inter][inter] for text and [JetBrains Mono][jetbrains-mono] for code by default.
The two options are independent and both default to `true`.

- Set `bundleDefaultFont: false` to omit Inter. Text falls back to the browser's sans-serif font.
- Set `bundleDefaultCodeFont: false` to omit JetBrains Mono. Code falls back to Consolas, Liberation Mono, Menlo, Courier or the browser's monospace font.

The options control font files copied by the generator and font declarations in stylesheets built with `compileStyle`.
The package's `style.css` and `site.css` exports include both font declarations when served directly.

Load your own fonts in your stylesheet and set the variables for the fonts you want to replace:

```css
:root {
    --docs-font-family: AwesomeFont, sans-serif;
    --docs-heading-font-family: var(--docs-font-family);
    --docs-code-font-family: "Awesome Code", monospace;
}
```

To omit both bundled fonts, set both options to `false`:

```ts name=original hidden
import { Generator } from "@forsakringskassan/docs-generator";

/* --- cut above --- */

const docs = new Generator(import.meta.dirname, {
    site: { name: "Awesome Site", lang: "en" },
    setupPath: "src/setup.ts",
});
```

```ts compare=original
import { Generator } from "@forsakringskassan/docs-generator";

/* --- cut above --- */

const docs = new Generator(import.meta.dirname, {
    site: { name: "Awesome Site", lang: "en" },
    bundleDefaultFont: false,
    bundleDefaultCodeFont: false,
    setupPath: "src/setup.ts",
});
```

[inter]: https://rsms.me/inter/
[jetbrains-mono]: https://www.jetbrains.com/lp/mono/
