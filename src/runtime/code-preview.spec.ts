import { describe, expect, it, vi } from "vitest";
import { toggleMarkup } from "./code-preview";

vi.useFakeTimers();

describe("toggleMarkup()", () => {
    it("should expand markup", () => {
        expect.assertions(4);
        const element = document.createElement("div");
        element.innerHTML = /* HTML */ `
            <div class="code-preview">
                <button type="button">
                    <docs-icon name="code"></docs-icon>Visa kod
                </button>
                <div class="code-preview__expand animate-expand">
                    <pre class="code-preview__markup"></pre>
                </div>
            </div>
        `;
        const button = element.querySelector("button")!;
        const expand = element.querySelector(".code-preview__expand")!;
        toggleMarkup(button);
        vi.runAllTimers();
        expect(button.getAttribute("aria-expanded")).toBe("true");
        expect(button.textContent.trim()).toBe("Dölj kod");
        expect(expand.hasAttribute("hidden")).toBeFalsy();
        expect(expand.classList).not.toContain("animate-expand");
    });

    it("should collapse markup", () => {
        expect.assertions(4);
        const element = document.createElement("div");
        element.innerHTML = /* HTML */ `
            <div class="code-preview">
                <button type="button">
                    <docs-icon name="code"></docs-icon>Dölj kod
                </button>
                <div class="code-preview__expand">
                    <pre class="code-preview__markup"></pre>
                </div>
            </div>
        `;
        const button = element.querySelector("button")!;
        const expand = element.querySelector(".code-preview__expand")!;
        toggleMarkup(button);
        vi.runAllTimers();
        expect(button.getAttribute("aria-expanded")).toBe("false");
        expect(button.textContent.trim()).toBe("Visa kod");
        expect(expand.hasAttribute("hidden")).toBeTruthy();
        expect(expand.classList).toContain("animate-expand");
    });

    it("should keep the panel open when reopened during collapse", () => {
        expect.assertions(3);
        const element = document.createElement("div");
        element.className = "code-preview";
        element.innerHTML = /* HTML */ `
            <button type="button" aria-expanded="true">
                <docs-icon name="code"></docs-icon>Dölj kod
            </button>
            <div class="code-preview__expand">
                <pre class="code-preview__markup"></pre>
            </div>
        `;
        const button = element.querySelector("button")!;
        const expand = element.querySelector(".code-preview__expand")!;

        toggleMarkup(button);
        vi.advanceTimersByTime(100);
        toggleMarkup(button);
        vi.runAllTimers();

        expect(expand.hasAttribute("hidden")).toBe(false);
        expect(button.textContent.trim()).toBe("Dölj kod");
        expect(button.getAttribute("aria-expanded")).toBe("true");
    });
});
