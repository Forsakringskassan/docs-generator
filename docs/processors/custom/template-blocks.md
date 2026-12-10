---
title: Template blocks
name: addTemplateBlock
layout: article
---

A processor can inject content into the rendered pages with `context.addTemplateBlock()`.
The content is added to a named container in the template, such as the header toolbar or the footer.

```ts nocompile nolint
context.addTemplateBlock(container, id, renderer, options);
```

`container: string`
: Name of the template container to add the block to.
The container must exist in the template or nothing is rendered.

`id: string`
: A unique identifier for this block.

`renderer: TemplateBlockRenderer`
: Describes how to render the block content, either from a template file or from a callback.

`options: TemplateBlockOptions` {@optional}
: Options for the block.

## Usage

Call `addTemplateBlock()` from the processor handler:

```ts
import { type Processor } from "@forsakringskassan/docs-generator";

/* --- cut above --- */

export function myProcessor(): Processor {
    return {
        name: "awesome-processor",
        before: "render",
        handler(context) {
            context.addTemplateBlock("toolbar", "awesome-doodad", {
                filename: "partials/awesome-doodad.html",
            });
        },
    };
}
```

The processor must run before the `render` stage, or the block is added after the pages are rendered and never shows up.

## Renderers

### Template file

Pass `filename` to render a template file with the templating engine.
The file is looked up in the template folders, so you can ship a default template and users can {@link overriding-templates override it}.

The template is rendered with the same data as the page, so variables such as `doc` and `site` are available.
Use `data` to pass more variables to the template:

```ts
import { type ProcessorContext } from "@forsakringskassan/docs-generator";

declare const context: ProcessorContext;

/* --- cut above --- */

context.addTemplateBlock("footer:right", "contact", {
    filename: "partials/contact.html",
    data: {
        email: "support@example.net",
    },
});
```

`partials/contact.html`:

```html static
<a class="docs-footer__anchor" href="mailto:{{ email }}">Contact us</a>
```

Keys in `data` take precedence over page variables with the same name.

### Render callback

Pass `render()` to return the markup directly:

```ts
import { type ProcessorContext } from "@forsakringskassan/docs-generator";

declare const context: ProcessorContext;

/* --- cut above --- */

context.addTemplateBlock("head", "theme-color", {
    render() {
        return `<meta name="theme-color" content="#4a90d9">`;
    },
});
```

The returned string is inserted as-is, without escaping.
Escape any user-provided content yourself.

## Options

::: api properties
interface:TemplateBlockOptions
:::

```ts
import { type ProcessorContext } from "@forsakringskassan/docs-generator";

declare const context: ProcessorContext;

/* --- cut above --- */

context.addTemplateBlock(
    "toolbar",
    "build-time",
    {
        filename: "partials/build-time.html",
        data: { buildTime: new Date().toISOString() },
    },
    { volatile: true },
);
```

::: info

The `@forsakringskassan/docs-generator` does not use `volatile` yet.
Set it anyway for blocks with changing content, so they work correctly with future versions.

:::

## Containers

The builtin templates have these containers:

| Container          | Placement                                                 |
| ------------------ | --------------------------------------------------------- |
| `head`             | End of `<head>`.                                          |
| `body:begin`       | Start of `<body>`, before the page layout.                |
| `body:end`         | End of `<body>`.                                          |
| `header:left`      | Left column of the {@link header}.                        |
| `toolbar`          | Right column of the {@link header}.                       |
| `footer:left`      | Left column of the {@link footer}.                        |
| `footer:center`    | Center column of the {@link footer}.                      |
| `footer:right`     | Right column of the {@link footer}.                       |
| `footer`           | Unspecified column of the {@link footer} (default right). |
| `component:top`    | Top of the {@link component component layout}.            |
| `component:aside`  | Aside of the {@link component component layout}.          |
| `component:bottom` | Bottom of the {@link component component layout}.         |

The `example` layout only has the `head` container.

Blocks in the same container are rendered in the order they were added.

### Custom containers

Use the `container` tag to add a container to a {@link custom-layout custom layout} or an overridden template:

```html static
<aside>{% container "my-layout:aside" %}</aside>
```

Processors can then add blocks to `my-layout:aside`.
