import { type DocumentOutline, type DocumentOutlineEntry } from "../document";
import { generateId } from "./generate-id";

interface ParsedHeading {
    rank: number;
    title: string;
    anchor: string;
}

const matchHeading = /^(#+)([^#].*)$/gm;

function getHeadings(text: string): ParsedHeading[] {
    const state = {
        ids: new Set<string>(),
        counter: 1,
    };
    return Array.from(text.matchAll(matchHeading), (match) => {
        return parseHeading(match, state);
    });
}

function cleanTitle(text: string): string {
    return text.trim().replaceAll("`", "");
}

function parseHeading(
    match: RegExpMatchArray,
    state: { ids: Set<string>; counter: number },
): ParsedHeading {
    const [, prefix, text] = match;
    const rank = prefix.length; // # -> 1, ## -> 2, etc
    const { id, deduplicated } = generateId(text, state);
    state.ids.add(id);
    return {
        rank,
        title: cleanTitle(text),
        anchor: deduplicated,
    };
}

/**
 * Get document outline (headings) from text.
 *
 * @public
 */
export function getDocumentOutline(
    text: string,
    _format: "markdown",
): DocumentOutline {
    const entries = getHeadings(text);

    /* Create a stack of heading levels starting at a "virtual" level 0, the
     * first heading is always inserted as a child to this virtal heading.*/
    const root = { title: "", rank: 0, anchor: "", subheadings: [] };
    const stack: DocumentOutlineEntry[] = [root];

    /* eslint-disable-next-line @typescript-eslint/no-non-null-assertion --
     * "should" never be undefined, if it is let it crash so the underlying
     * cause can be fixed instead */
    const top = (): DocumentOutlineEntry => stack.at(-1)!;

    for (const entry of entries) {
        const heading: DocumentOutlineEntry = {
            title: entry.title,
            rank: entry.rank,
            anchor: entry.anchor,
            subheadings: [],
        };

        /* If the top entry of the stack has a higher rank we pop the stack
         * until we reach the first one with a lower rank. This includes
         * siblings with the same rank, e.g. a `##` following another `##` will
         * be inserted under the parent and not as a child of the previous
         * `##` */
        while (top().rank >= entry.rank) {
            stack.pop();
        }

        /* Insert this heading as a subheading of the current top of the stack
         * and push this heading as the current top so subsequent headings (with
         * higher rank) will be inserted as a child of this one */
        top().subheadings.push(heading);
        stack.push(heading);
    }

    /* All the subheadings of the virtual root heading will now be the document
     * outline */
    return root.subheadings;
}
