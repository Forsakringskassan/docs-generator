---
title: Inline tags
layout: article
---

Inline tags are helpers which can be used in Markdown documents.
Tags are expanded after rendering the document and can be used in regular markdown as well as in inline HTML.
Tags are not escaped or quoted, you need to ensure the value is properly escaped for your context (e.g. escape quotes if inserting a value into an HTML attribute).

Tags use the format `{@@TAG PARAMETERS}` where `TAG` is the tag identifier and `PARAMETERS` is an optional space-separated list of parameters passed to the tag helper.

## Link

- Usage: `{@@link TARGET [TITLE..]}`

Creates a link to a different document.
The link `href` will be determined automatically (even if the document is later moved).
If the link cannot be resolved unambiguously it is undefined which document will be linked, try to always use a unique target.

::: info Tip

`{@@link}` is the recommended way to link between documents within the same site.

:::

TARGET can be one of:

- the unique document id
- an unambiguous document name
- an unambiguous document alias
- a target resolved by a {@link processors#link_resolver link resolver}
- an external HTTP(S) URL

The ID may optionally contain `#` to link to a specific heading.

Title is an optional link text.
If the title is omitted, the link text is derived from the linked document (typically its title) or, for an external URL, from the URL.
If the link key matches a component name of the linked document, the component name is shown as code instead.

**Input:**

```md
- {@@link component:MyAwesomeComponent}
- {@@link component:MyAwesomeComponent#api}
- {@@link component:MyAwesomeComponent The Awesome Component}
```

**Output:**

```html borderless
<ul>
    <li>
        <a href="./components/my-awesome-component.html">
            MyAwesomeComponent
        </a>
    </li>
    <li>
        <a href="./components/my-awesome-component.html#api">
            MyAwesomeComponent
        </a>
    </li>
    <li>
        <a href="./components/my-awesome-component.html">
            The Awesome Component
        </a>
    </li>
</ul>
```

## Optional

- Usage: `{@@optional}`

Creates a badge to mark something as optional.

**Input:**

```md
{@@optional}
```

**Output:**

{@optional}

## Variable

- Usage: `{@@variable VARIABLE}`

Inserts the content of a template variable.

Variables are either predefined variables or custom variables registered by processors via `context.setTemplateData(key, value)`).
Numbers are converted to strings, other non-string values are serialized as JSON.
If the variable cannot be found or is null, rendering will fail.

Given a custom variable `name` set to `"World"`:

**Input:**

```md
Hello {@@variable name}!
```

**Output:**

```html borderless
<p class="docs-paragraph">Hello World!</p>
```
