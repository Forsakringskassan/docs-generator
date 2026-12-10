import { type Cache } from "../cache";

/**
 * Options supplied by the generator to a deferred file reader.
 *
 * @public
 * @since %version%
 */
export interface FileReaderOptions {
    /**
     * The cache of the generator.
     *
     * @since %version%
     */
    readonly cache: Cache;
}
