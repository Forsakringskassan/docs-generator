import { type ParserPlugin, parse } from "@babel/parser";
import traverseModule from "@babel/traverse";
import { type Node } from "@babel/types";
import { type ScriptSource } from "./walk-dependencies";

/* hack as @babel/traverse doesnt play nicely with import */
type BabelTraverse = typeof traverseModule;
const traverse: BabelTraverse =
    "default" in traverseModule
        ? (traverseModule.default as BabelTraverse)
        : traverseModule;

function getPlugins(lang: string): ParserPlugin[] {
    switch (lang) {
        case "ts":
            return ["typescript"];
        case "tsx":
            return ["typescript", "jsx"];
        default:
            return ["jsx"];
    }
}

function getStringValue(node: Node | null | undefined): string | null {
    return node?.type === "StringLiteral" ? node.value : null;
}

/**
 * Find all import specifiers in a script using `@babel/parser`.
 *
 * Handles static imports (including type-only), re-exports, dynamic imports,
 * `import x = require(..)` and `import("..")` types.
 *
 * @internal
 */
export function babelSpecifiers(script: ScriptSource): string[] {
    const { code, lang } = script;
    const ast = parse(code, {
        sourceType: "module",
        plugins: getPlugins(lang),
    });
    const found: Array<string | null> = [];
    traverse(ast, {
        ImportDeclaration(path) {
            found.push(getStringValue(path.node.source));
        },
        ExportAllDeclaration(path) {
            found.push(getStringValue(path.node.source));
        },
        ExportNamedDeclaration(path) {
            found.push(getStringValue(path.node.source));
        },
        ImportExpression(path) {
            found.push(getStringValue(path.node.source));
        },
        TSImportType(path) {
            found.push(getStringValue(path.node.source));
        },
        TSExternalModuleReference(path) {
            found.push(getStringValue(path.node.expression));
        },
    });
    return found.filter((it) => it !== null);
}
