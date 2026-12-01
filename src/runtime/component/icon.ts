const svgNamespace = "http://www.w3.org/2000/svg";

function sanitize(value: string): string {
    return value.replaceAll(/[^a-z-]+/g, "");
}

export class Icon extends HTMLElement {
    public static get observedAttributes(): string[] {
        return ["name"];
    }

    private readonly svg = document.createElementNS(svgNamespace, "svg");
    private readonly use = document.createElementNS(svgNamespace, "use");

    public connectedCallback(): void {
        this.svg.setAttribute("focusable", "false");
        this.svg.setAttribute("aria-hidden", "true");
        this.svg.append(this.use);
        this.append(this.svg);
        this.updateIcon();
    }

    public attributeChangedCallback(): void {
        this.updateIcon();
    }

    private updateIcon(): void {
        const name = this.getAttribute("name");
        if (name) {
            this.use.setAttribute("href", `#docs-icon-${sanitize(name)}`);
        } else {
            this.use.toggleAttribute("href", false);
        }
    }
}
