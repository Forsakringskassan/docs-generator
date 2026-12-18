import { describe, expect, it } from "vitest";
import { toggleMarkup } from "./code-preview";

describe("toggleMarkup()", () => {
    it("keeps the panel, button label and expanded state in sync across repeated clicks", () => {
        expect.assertions(9);
        const root = document.createElement("div");
        root.className = "code-preview";
        root.innerHTML = /* HTML */ `
            <button type="button" aria-expanded="false">
                <docs-icon name="code"></docs-icon>Visa kod
            </button>
            <div class="code-preview__expand" hidden></div>
        `;
        const button = root.querySelector("button")!;
        const panel = root.querySelector<HTMLElement>(".code-preview__expand")!;

        for (const expanded of [true, false, true]) {
            toggleMarkup(button);
            expect(panel.hidden).toBe(!expanded);
            expect(button.getAttribute("aria-expanded")).toBe(String(expanded));
            expect(button.textContent.trim()).toBe(
                expanded ? "Dölj kod" : "Visa kod",
            );
        }
    });
});
