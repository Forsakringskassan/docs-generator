declare module "../state-map" {
    export interface StateMap {
        [exampleDependenciesState]: ExampleDependencies;
    }
}

/**
 * Files needed by each compiled example, keyed by `exampleDependenciesKey()`.
 *
 * @internal
 */
export type ExampleDependencies = Map<string, string[]>;

/**
 * State holding the files needed by each compiled example (populated when
 * rendering documents).
 *
 * @internal
 */
export const exampleDependenciesState = Symbol("example-dependencies");

/**
 * Get the key used to lookup dependencies for an example.
 *
 * @internal
 * @param parent - Path to the document containing the example.
 * @param src - Path to the example file.
 */
export function exampleDependenciesKey(parent: string, src: string): string {
    return `${parent}\0${src}`;
}
