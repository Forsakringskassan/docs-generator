interface Elements {
    root: Element;
    preview: HTMLElement;
    markup: HTMLPreElement;
    expand: HTMLElement;
}

const animationTimers = new WeakMap<HTMLElement, number>();

function getElements(element: HTMLElement): Elements {
    /* eslint-disable @typescript-eslint/no-non-null-assertion -- code matches markup, rather have it crash if it doesn't */
    const root = element.closest(".code-preview")!;
    const preview = root.querySelector<HTMLElement>(".code-preview__preview")!;
    const markup = root.querySelector<HTMLPreElement>(".code-preview__markup")!;
    const expand = root.querySelector<HTMLElement>(".code-preview__expand")!;
    /* eslint-enable @typescript-eslint/no-non-null-assertion */
    return {
        root,
        preview,
        markup,
        expand,
    };
}

export function toggleMarkup(button: HTMLElement): void {
    const { expand, markup } = getElements(button);
    const expanded = button.getAttribute("aria-expanded");
    const isOpen =
        expanded === null
            ? !expand.classList.contains("animate-expand")
            : expanded === "true";
    window.clearTimeout(animationTimers.get(expand));
    button.setAttribute("aria-expanded", String(!isOpen));
    const label = button.lastChild; // The label follows the code icon.
    if (label instanceof Text) {
        label.data = isOpen ? "Visa kod" : "Dölj kod";
    }

    expand.hidden = false;
    const rect = markup.getBoundingClientRect();
    expand.style.height = `${String(rect.height)}px`;
    expand.classList.add("animate-expand", "animate-expand--expanded");

    if (isOpen) {
        queueMicrotask(() => {
            if (button.getAttribute("aria-expanded") !== "false") {
                return;
            }
            expand.classList.remove("animate-expand--expanded");
            expand.style.height = "0px";
        });
    }

    const timer = window.setTimeout(() => {
        animationTimers.delete(expand);
        if (isOpen) {
            expand.hidden = true;
        } else {
            expand.classList.remove(
                "animate-expand",
                "animate-expand--expanded",
            );
            expand.style.height = "";
        }
    }, 500);
    animationTimers.set(expand, timer);
}
