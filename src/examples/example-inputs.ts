declare module "../state-map" {
    export interface StateMap {
        [exampleInputsState]: ExampleInputs;
    }
}

/**
 * Map of example source file to all files used when compiling the example
 * (including the source file itself).
 *
 * @internal
 */
export type ExampleInputs = Map<string, Set<string>>;

/**
 * State key for {@link ExampleInputs}, populated when examples are compiled
 * during rendering.
 *
 * @internal
 */
export const exampleInputsState = Symbol("example-inputs");
