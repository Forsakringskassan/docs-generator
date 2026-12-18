export function toggleMarkup(button: HTMLElement): void {
    const panel = button
        .closest(".code-preview")
        ?.querySelector<HTMLElement>(".code-preview__expand");
    if (!panel) {
        return;
    }

    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
    const label = button.lastChild; // The label follows the code icon.
    if (label instanceof Text) {
        label.data = panel.hidden ? "Visa kod" : "Dölj kod";
    }
}
