import { defineConfig, defineMetadata } from "html-validate";

const components = defineMetadata({
    "docs-icon": {
        inherit: "svg",
        permittedContent: [],
        textContent: "none",
        attributes: {
            name: {
                required: true,
                enum: [
                    "arrow-down",
                    "chevrons-left",
                    "circle",
                    "close",
                    "code",
                    "fullscreen",
                    "i",
                    "menu",
                    "search",
                ],
            },
        },
    },
    style: {
        flow: true,
    },
});

export default defineConfig({
    root: true,
    extends: [
        "html-validate:recommended",
        "html-validate:document",
        "html-validate:prettier",
    ],
    elements: ["html5", components],
    rules: {
        /* disallow absolute urls */
        "allowed-links": [
            "error",
            {
                allowExternal: true,
                allowRelative: true,
                allowAbsolute: false,
                allowBase: true,
            },
        ],

        /* some pages, especially imported README files, already have a h1 */
        "heading-level": [
            "error",
            {
                allowMultipleH1: true,
            },
        ],

        "no-inline-style": "off",
        "no-trailing-whitespace": "off",

        /* as a hack some rules are disabled in the generated output (so users
         * of doc-generator can benefin) but also in this configuration, so to
         * prevent errors for unused disabled rules we disable this rule */
        "no-unused-disable": "off",

        /* generated examples does not have sri (yet) */
        "require-sri": "off",

        /* only allow known elements and attributes */
        "no-unknown-elements": "error",
        "no-unknown-attributes": "error",
    },
});
