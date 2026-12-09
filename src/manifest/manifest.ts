/**
 * @public
 */
export interface Manifest {
    pages: Array<{
        path: string;
        /** Path to the source document (relative to the project root) */
        src: string;
        title: string;
        redirect: null | string;
        outline: Array<{ heading: string; anchor: string }>;
        examples: Array<{
            name?: string;
            /** Path to imported example file (relative to project root) or `null` if example is inline */
            src: string | null;
            /**
             * Paths to all files needed by the example (relative to project
             * root): the example file itself and all local files it
             * (transitively) imports, including type-only imports. Empty if
             * the example is inline.
             */
            files: string[];
            selector: string;
            language: string;
            tags: string[];
        }>;
        resources: Array<{
            /** Path to resource file referenced by the document (relative to project root) */
            src: string;
        }>;
    }>;
}
