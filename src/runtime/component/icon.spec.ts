import { FileSystemConfigLoader, HtmlValidate } from "html-validate";
import { describe, expect, it } from "vitest";
import "html-validate/vitest";
import { Icon } from "./icon";

expect.addSnapshotSerializer({
    test() {
        return true;
    },
    serialize: String,
});

customElements.define("test-icon", Icon);

it("renders icon using svg spritesheet", () => {
    expect.assertions(1);
    document.body.innerHTML = '<test-icon name="search"></test-icon>';
    const icon = document.querySelector("test-icon");
    expect(icon?.innerHTML).toMatchInlineSnapshot(
        `<svg focusable="false" aria-hidden="true"><use href="#docs-icon-search"></use></svg>`,
    );
});

it("should handle when name attribute changes", () => {
    expect.assertions(2);
    document.body.innerHTML = /* HTML */ `
        <test-icon name="search"></test-icon>
    `;
    const icon = document.querySelector("test-icon");
    const use = icon?.querySelector("use");
    expect(use?.getAttribute("href")).toBe("#docs-icon-search");
    icon?.setAttribute("name", "circle");
    expect(use?.getAttribute("href")).toBe("#docs-icon-circle");
});

describe("html-validate", () => {
    const loader = new FileSystemConfigLoader();
    const htmlvalidate = new HtmlValidate(loader);

    it("should require non-empty name attribute", async () => {
        expect.assertions(1);
        const markup = /* HTML */ `
            <!doctype html>
            <docs-icon></docs-icon>
            <docs-icon name></docs-icon>
            <docs-icon name=""></docs-icon>
        `;
        const report = await htmlvalidate.validateString(markup, "test.html");
        await expect(report).toMatchInlineCodeframe(`
          error: <docs-icon> is missing required "name" attribute (element-required-attributes)
            1 |
            2 |             <!doctype html>
          > 3 |             <docs-icon></docs-icon>
              |              ^^^^^^^^^
            4 |             <docs-icon name></docs-icon>
            5 |             <docs-icon name=""></docs-icon>
            6 |
          Selector: docs-icon:nth-child(1)
          error: Attribute "name" is missing value (attribute-allowed-values)
            2 |             <!doctype html>
            3 |             <docs-icon></docs-icon>
          > 4 |             <docs-icon name></docs-icon>
              |                        ^^^^
            5 |             <docs-icon name=""></docs-icon>
            6 |
          Selector: docs-icon:nth-child(2)
          error: Attribute "name" has invalid value "" (attribute-allowed-values)
            3 |             <docs-icon></docs-icon>
            4 |             <docs-icon name></docs-icon>
          > 5 |             <docs-icon name=""></docs-icon>
              |                        ^^^^
            6 |
          Selector: docs-icon:nth-child(3)
        `);
    });

    it("should allow valid name", async () => {
        expect.assertions(1);
        const markup = /* HTML */ `
            <!doctype html>
            <docs-icon name="circle"></docs-icon>
        `;
        const report = await htmlvalidate.validateString(markup, "test.html");
        await expect(report).toBeValid();
    });

    it("should allow aria-hidden", async () => {
        expect.assertions(1);
        const markup = /* HTML */ `
            <!doctype html>
            <docs-icon name="circle" aria-hidden></docs-icon>
        `;
        const report = await htmlvalidate.validateString(markup, "test.html");
        await expect(report).toBeValid();
    });

    it("should allow role with aria-label", async () => {
        expect.assertions(1);
        const markup = /* HTML */ `
            <!doctype html>
            <docs-icon
                name="circle"
                role="img"
                aria-label="Awesome circle"
            ></docs-icon>
        `;
        const report = await htmlvalidate.validateString(markup, "test.html");
        await expect(report).toBeValid();
    });
});
