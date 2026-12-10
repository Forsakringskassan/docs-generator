import path from "node:path";
import {
    Generator,
    frontMatterFileReader,
} from "@forsakringskassan/docs-generator";

const base = path.basename(import.meta.dirname);
const outputFolder = path.join("../../public/integration-tests", base);

const docs = new Generator(import.meta.dirname, {
    site: {
        name: "Integration test: minimal",
        lang: "en",
    },
    outputFolder,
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
