import {
    type Cache,
    type CacheFlushFilter,
    type CacheGetOptions,
    type CacheKey,
    type CacheValue,
} from "./cache";
import { type DependencyLookupOptions } from "./dependency-graph";

/**
 * Base class for cache implementations. Implements the convenience methods on
 * top of the abstract methods.
 *
 * @internal
 */
export abstract class BaseCache implements Cache {
    public abstract get<K extends CacheKey>(
        resource: string,
        key: K,
        options?: CacheGetOptions,
    ): Promise<CacheValue<K> | undefined>;

    public abstract flush(filter?: CacheFlushFilter): Promise<void>;

    public abstract setFingerprint(
        resource: string,
        fingerprint: string,
    ): Promise<void>;

    public abstract getDependencies(
        resource: string,
        options?: DependencyLookupOptions,
    ): Promise<string[]>;

    public abstract getDependents(
        resource: string,
        options?: DependencyLookupOptions,
    ): Promise<string[]>;

    /**
     * Store a record in the cache, replacing any previous record.
     *
     * @param timestamp - The time (milliseconds since epoch) the value was
     * known to be up-to-date, by default the current time.
     */
    public abstract set<K extends CacheKey>(
        resource: string,
        key: K,
        value: CacheValue<K>,
        timestamp?: number,
    ): Promise<void>;

    public getOrInsert<K extends CacheKey>(
        resource: string,
        key: K,
        value: CacheValue<K>,
        options?: CacheGetOptions,
    ): Promise<CacheValue<K>> {
        return this.getOrInsertComputed(resource, key, () => value, options);
    }

    public async getOrInsertComputed<K extends CacheKey>(
        resource: string,
        key: K,
        compute: () => CacheValue<K> | Promise<CacheValue<K>>,
        options?: CacheGetOptions,
    ): Promise<CacheValue<K>> {
        const cached = await this.get(resource, key, options);
        if (cached !== undefined) {
            return cached;
        }
        /* the timestamp is taken before computing so a resource modified
         * while computing makes the record stale */
        const timestamp = Date.now();
        const value = await compute();
        await this.set(resource, key, value, timestamp);
        return value;
    }
}
