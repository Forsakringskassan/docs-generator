import path from "node:path";
import {
    Generator,
    frontMatterFileReader,
} from "@forsakringskassan/docs-generator";

const base = path.basename(import.meta.dirname);
const outputFolder = path.join("../../public/integration-tests", base);

const docs = new Generator(import.meta.url, {
    site: {
        name: "Integration test: navigation",
        lang: "en",
    },
    outputFolder,
    templateFolders: ["./docs/templates"],
    processors: [
        {
            name: "awesome-widget",
            before: "render",
            handler(context) {
                context.addTemplateBlock("toolbar", "awesome-widget", {
                    filename: "partials/awesome-widget.html",
                });
            },
        },
    ],
    sourceFiles: [
        {
            include: "docs/**/*.md",
            basePath: "./docs/",
            fileReader: frontMatterFileReader,
        },
    ],
});

docs.compileStyle("main", "./docs/src/main.scss", {
    appendTo: "head",
});

export default docs;
