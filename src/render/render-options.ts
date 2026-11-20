import { type i18n } from "i18next";
import { type DocumentPage } from "../document";
import { type LinkResolver } from "../link-resolver";
import {
    type TemplateBlockData,
    type TemplateData,
} from "../processor-context";

/**
 * @internal
 */
export interface RenderOptions {
    site: {
        name: string;
        lang: string;
    };
    outputFolder: string;
    cacheFolder: string;
    exampleFolders: string[];
    i18n: i18n;
    templateFolders: string[];
    setupPath: string | null;
    templateBlocks: Map<string, Array<TemplateBlockData<unknown>>>;
    templateData: TemplateData & Record<string, unknown>;
    readonly linkResolvers: LinkResolver[];

    markdown: {
        messagebox?: {
            title?: Record<string, string>;
        };
    };

    addResource(this: void, dst: string, src: string): void;
    addDependencies(filePath: string, files: Iterable<string>): void;
}
