import { type Processor, type ProcessorDependency } from "./processor";

export type NormalizedProcessor<T extends Processor = Processor> = Omit<
    T,
    "before" | "after"
> & {
    before: string[];
    after: string[];
};

function toArray(dep?: ProcessorDependency): string[] {
    if (!dep) {
        return [];
    }
    return typeof dep === "string" ? [dep] : [...dep];
}

/**
 * Normalize processor dependencies so `before` and `after` are always arrays
 * and legacy `stage` is migrated to `after`.
 *
 * @internal
 */
export function normalizeProcessors<T extends Processor>(
    processors: readonly T[],
): Array<NormalizedProcessor<T>> {
    return processors.map((proc) => {
        const before = toArray(proc.before);
        const after = toArray(proc.after);

        /* eslint-disable @typescript-eslint/no-deprecated -- migrate legacy stage property to after */
        if (proc.stage && !after.includes(proc.stage)) {
            after.push(proc.stage);
        }
        /* eslint-enable @typescript-eslint/no-deprecated */

        return {
            ...proc,
            before,
            after,
        };
    });
}
