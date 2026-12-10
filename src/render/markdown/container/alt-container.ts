import { getDocumentBody } from "../../../document";
import { findDocument } from "../../../utils/find-document";
import { type ContainerCallback } from "./container-callback";
import { type ContainerContext } from "./container-context";

/**
 * Create a container renderer "alt" to render alternative texts.
 *
 * @internal
 */
export function altContainer(context: ContainerContext): ContainerCallback {
    const { md, env, docs } = context;
    return (tokens, index) => {
        const token = tokens[index];
        const needle = token.info;
        const tags = token.info.trim().split(/\s+/);
        const result = findDocument(docs, needle);

        if (!result.document) {
            return md.render(token.content, env);
        }

        const { document, kind, reference } = result;
        if (result.document.format === "markdown") {
            env.includedDocuments?.add(document);
            const body = getDocumentBody(document, tags, { kind, reference });
            return md.render(body, env);
        }

        return md.render(token.content, env);
    };
}
