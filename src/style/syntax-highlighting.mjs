import fs from "node:fs/promises";

async function buildSyntaxHighlighting() {
    const [light, dark] = await Promise.all(
        ["light", "dark"].map((scheme) => {
            const url = import.meta.resolve(
                `highlight.js/styles/a11y-${scheme}.css`,
            );
            return fs.readFile(new URL(url), "utf8");
        }),
    );
    const color = /\b((?:background|color): )(#[\da-f]{6})\b/giu;
    const structure = (css) =>
        css.replaceAll(/\/\*[\s\S]*?\*\//gu, "").replaceAll(color, "$1#");
    if (structure(light) !== structure(dark)) {
        throw new Error(
            "The Highlight.js light and dark styles must have matching rules",
        );
    }
    const darkColors = dark
        .matchAll(color)
        .map((match) => match[2])
        .toArray();
    let index = 0;
    return light.replaceAll(color, (_match, property, themeColor) => {
        // Keep Highlight.js titles readable on the documentation code surface.
        const lightColor = themeColor === "#007faa" ? "#007394" : themeColor;
        return `${property}light-dark(${lightColor}, ${darkColors[index++]})`;
    });
}

export const syntaxHighlighting = await buildSyntaxHighlighting();

const baseRule = /^\.hljs\s*\{([^}]*)\}/mu.exec(syntaxHighlighting);
const foreground = /(?:^|;)\s*color:\s*([^;}]+)/u.exec(baseRule?.[1] ?? "");
if (!foreground) {
    throw new Error("Missing foreground color in the Highlight.js base rule");
}
export const highlightTextColor = foreground[1].trim();
