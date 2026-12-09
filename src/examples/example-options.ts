/**
 * @internal
 */
export interface ExampleOptions {
    /** example sourcecode */
    source: string;
    /** language the sourcecode is in or "auto" if unknown */
    language: string | "auto";
    /** absolute path to the filename with the example sourcecode */
    filename: string;
    /** absolute path to document containing this example */
    parent: string;
    /** output path of the page containing this example (relative to output folder) */
    page: string;
    /**
     * Number of times each example has been generated on the current page so
     * far. Shared between all calls for the same page and updated by
     * `generateExample()` so repeated examples get distinct ids.
     */
    occurrences: Map<string, number>;
    /** absolute path to setup function */
    setupPath: string | null;
    /** list of folders to search when importing examples */
    exampleFolders: string[];
    /** Tags */
    tags: string[];

    /** A previously constructed fileMatcher() for matching imported files */
    fileMatcher(this: void, filename: string, context?: string): string;
}
