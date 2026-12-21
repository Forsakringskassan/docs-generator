import mermaid from "mermaid";
import { onContentReady } from "./on-content-ready";

const darkPreference = window.matchMedia("(prefers-color-scheme: dark)");
const sources = new WeakMap<HTMLElement, string>();
let rendering = Promise.resolve();
let activeDarkMode: boolean | undefined;

function isDarkMode(): boolean {
    const colorSchemes = new Set(
        getComputedStyle(document.documentElement).colorScheme.split(" "),
    );
    return (
        colorSchemes.has("dark") &&
        (!colorSchemes.has("light") || darkPreference.matches)
    );
}

async function renderAfter(previous: Promise<void>): Promise<void> {
    await previous;
    const darkMode = isDarkMode();
    const themeChanged = darkMode !== activeDarkMode;
    if (themeChanged) {
        const theme = darkMode ? "redux-dark-color" : "redux-color";
        mermaid.initialize({
            startOnLoad: false,
            theme: darkMode ? "dark" : "default",
            darkMode,
            block: { theme },
            flowchart: { theme },
            gitGraph: { theme },
            themeVariables: {
                dropShadow: "none",
                ...(darkMode && { useGradient: false }),
                commitLabelFontSize: "16px",
            },
        });
        activeDarkMode = darkMode;
    }

    const nodes = [];
    for (const diagram of document.querySelectorAll<HTMLElement>(".mermaid")) {
        if (diagram.dataset.processed) {
            const source = sources.get(diagram);
            if (!themeChanged || source === undefined) {
                continue;
            }
            diagram.innerHTML = source;
            delete diagram.dataset.processed;
        }
        sources.set(diagram, diagram.innerHTML);
        nodes.push(diagram);
    }
    if (nodes.length > 0) {
        await mermaid.run({ nodes, suppressErrors: true });
    }
}

function renderDiagrams(): void {
    // Mermaid uses shared configuration while it renders diagrams asynchronously.
    rendering = renderAfter(rendering);
}

onContentReady(renderDiagrams);
window.addEventListener("docs:navigation", renderDiagrams);
darkPreference.addEventListener("change", renderDiagrams);
new MutationObserver(renderDiagrams).observe(document.documentElement, {
    attributes: true,
});
