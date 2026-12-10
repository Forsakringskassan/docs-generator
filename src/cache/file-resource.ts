import path from "node:path/posix";

/**
 * Get the resource identifier for a file.
 *
 * @public
 * @since %version%
 * @param filePath - Path to the file, relative to the working directory.
 * @returns The resource identifier, e.g. `fs:docs/foo.md`.
 */
export function fileResource(filePath: string): string {
    return `fs:${path.normalize(filePath.replaceAll("\\", "/"))}`;
}
