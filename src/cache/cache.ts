import { type DocumentOutline } from "../document";
import { type ComponentAPI } from "../file-reader/vue-file-reader/component-api";
import { type DependencyLookupOptions } from "./dependency-graph";

/**
 * Maps each property key to the type of the value stored for that property.
 * The same property has the same type no matter what resource it is stored
 * for.
 *
 * Values must be serializable as JSON.
 *
 * Add your own properties by extending this interface with declaration
 * merging.
 *
 * @public
 * @since %version%
 */
export interface CacheProperties {
    /** The resources required to build this resource. */
    dependencies: string[];

    /**
     * The files generated when rendering this resource.
     *
     * @internal
     */
    output: string[];

    /**
     * The document outline of this resource.
     *
     * @internal
     */
    outline: DocumentOutline;

    /**
     * The API of the Vue component in this resource.
     *
     * @internal
     */
    componentApi: ComponentAPI;

    /**
     * Fingerprint of the source this resource (a compiled example) was
     * compiled from.
     *
     * @internal
     */
    compiledFrom: string;

    /**
     * Fingerprint of the lockfile the cache was created with.
     *
     * @internal
     */
    lockfile: string;
}

/**
 * The key of a property which can be stored in the cache.
 *
 * @public
 * @since %version%
 */
export type CacheKey = keyof CacheProperties;

/**
 * Maps anything that cannot be serialized as JSON to `never`.
 *
 * @public
 * @since %version%
 */
export type Serializable<T> = T extends string | number | boolean | null
    ? T
    : T extends (...args: never[]) => unknown
      ? never
      : T extends object
        ? { [K in keyof T]: Serializable<T[K]> }
        : never;

/**
 * The type of the value stored for a property.
 *
 * @public
 * @since %version%
 */
export type CacheValue<K extends CacheKey> = Serializable<CacheProperties[K]>;

/**
 * Options when reading from the cache.
 *
 * @public
 * @since %version%
 */
export interface CacheGetOptions {
    /**
     * When enabled the record is also considered stale if any of the
     * dependencies of the resource (recursively) has been modified.
     */
    deep?: boolean;
}

/**
 * @internal
 */
export interface CacheFlushFilter {
    /** Only flush records for this resource. */
    resource?: string;
    /** Only flush records for this property. */
    key?: CacheKey;
}

/**
 * A cache storing records identified by a resource and a property key.
 *
 * The resource is what the record relates to, typically a file such as
 * `fs:docs/foo.md`, where the prefix tells what kind of resource it is. The
 * property key tells which record to use for the resource, e.g. `outline`.
 *
 * @public
 * @since %version%
 */
export interface Cache {
    /**
     * Get a record from the cache.
     *
     * @returns The cached value or `undefined` if there is no record or the
     * record is stale.
     */
    get<K extends CacheKey>(
        resource: string,
        key: K,
        options?: CacheGetOptions,
    ): Promise<CacheValue<K> | undefined>;

    /**
     * Store a record in the cache, replacing any previous record.
     */
    set<K extends CacheKey>(
        resource: string,
        key: K,
        value: CacheValue<K>,
    ): Promise<void>;

    /**
     * Get a record from the cache. If there is no record or the record is
     * stale the given value is stored and returned instead.
     */
    getOrInsert<K extends CacheKey>(
        resource: string,
        key: K,
        value: CacheValue<K>,
        options?: CacheGetOptions,
    ): Promise<CacheValue<K>>;

    /**
     * Get a record from the cache. If there is no record or the record is
     * stale the callback is called and the result is stored and returned
     * instead.
     */
    getOrInsertComputed<K extends CacheKey>(
        resource: string,
        key: K,
        compute: () => CacheValue<K> | Promise<CacheValue<K>>,
        options?: CacheGetOptions,
    ): Promise<CacheValue<K>>;

    /**
     * Remove records from the cache:
     *
     * - With both `resource` and `key`: a single record.
     * - With only `resource`: all records for the resource.
     * - With only `key`: the records for the property for all resources.
     * - With neither: the entire cache.
     *
     * @internal
     */
    flush(filter?: CacheFlushFilter): Promise<void>;

    /**
     * Declare the current state of a resource which is not a file. The
     * resource is considered modified when the fingerprint differs from the
     * fingerprint previously set.
     *
     * @internal
     */
    setFingerprint(resource: string, fingerprint: string): Promise<void>;

    /**
     * Get the resources a resource depends on, as stored by the
     * `dependencies` property.
     */
    getDependencies(
        resource: string,
        options?: DependencyLookupOptions,
    ): Promise<string[]>;

    /**
     * Get the resources depending on a resource, as stored by the
     * `dependencies` property.
     */
    getDependents(
        resource: string,
        options?: DependencyLookupOptions,
    ): Promise<string[]>;
}
