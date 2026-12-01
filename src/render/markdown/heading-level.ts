import { type Env, type MarkdownIt, type Token } from "markdown-it";
import { generateId } from "../../utils/generate-id";
import { type MarkdownEnv } from "../markdown-env";

function getTokensText(tokens: Token[]): string {
    return tokens
        .filter((token) => ["text", "code_inline"].includes(token.type))
        .map((token) => token.content)
        .join("");
}

export function headingLevel(options: {
    initialLevel: number;
}): (md: MarkdownIt) => void {
    const { initialLevel } = options;
    const offset = initialLevel - 1;
    return function (md: MarkdownIt): void {
        /* eslint-disable-next-line camelcase -- upstream library uses snake_case */
        md.renderer.rules.heading_open = function (
            tokens,
            idx,
            _options,
            rawEnv: Env | undefined,
        ) {
            /* technical debt: we always pass in env but this cast isn't really safe */
            const env = rawEnv as MarkdownEnv;

            const { ids } = env;
            const { tag } = tokens[idx];
            const title = getTokensText(tokens[idx + 1]?.children ?? []);
            const { id, deduplicated } = generateId(title, {
                ids,
                get counter() {
                    return env.idDuplicateSuffix;
                },
                set counter(value) {
                    env.idDuplicateSuffix = value;
                },
            });

            ids.add(id);

            return tag.replace(/h(\d)/, (_, n: string) => {
                const level = Number(n) + offset;
                env.currentHeading = level;
                return `<h${String(level)} id="${deduplicated}" class="docs-heading docs-heading--h${n}"><a class="header-anchor" href="#${deduplicated}">`;
            });
        };
        /* eslint-disable-next-line camelcase -- upstream library uses snake_case */
        md.renderer.rules.heading_close = function (tokens, idx) {
            const { tag } = tokens[idx];
            return tag.replace(/h(\d)/, (_, n: string) => {
                const level = Number(n) + offset;
                return `</a></h${String(level)}>`;
            });
        };
    };
}
