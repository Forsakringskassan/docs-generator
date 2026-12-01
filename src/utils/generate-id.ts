const replacements = {
    å: "a",
    ä: "a",
    ö: "o",
};

function findVersion(text: string): [number, number, number] | null {
    const match = /(\d+)\.(\d+)\.(\d+) \(\d+-\d+-\d+\)/.exec(text);
    if (match) {
        return [Number(match[1]), Number(match[2]), Number(match[3])];
    }
    return null;
}

/**
 * Generate a URL safe id from a text, suitable to use with headings etc.
 *
 * @internal
 */
export function generateId(
    text: string,
    state: { ids: Set<string>; counter: number },
): { id: string; deduplicated: string } {
    const version = findVersion(text);
    const id = version
        ? `v${version.join("-")}`
        : text
              .toLowerCase()
              .trim()
              .replaceAll(
                  /[äåö]/g,
                  (m) => replacements[m as keyof typeof replacements],
              ) // åäö to aao
              .replaceAll(/[^\da-z]+/g, "_") // non-alphanum to dashes
              .replace(/^_+/, "") // remove leading dashes
              .replace(/_+$/, ""); // remove trailing dashes;

    if (state.ids.has(id)) {
        return { id, deduplicated: `${id}--${++state.counter}` };
    }

    return { id, deduplicated: id };
}
