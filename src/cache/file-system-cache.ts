import fs from "node:fs/promises";
import path from "node:path";
import { BaseCache } from "./base-cache";
import {
    type CacheFlushFilter,
    type CacheGetOptions,
    type CacheKey,
    type CacheValue,
} from "./cache";
import {
    type DependencyLookupOptions,
    DependencyGraph,
} from "./dependency-graph";

interface CacheRecord {
    value: unknown;
    /** when the value was known to be up-to-date */
    timestamp: number;
}

interface Fingerprint {
    fingerprint: string;
    /** when the fingerprint was last changed */
    modified: number;
}

/**
 * Version of the format the cache is stored in. Must be increased when the
 * format changes in a way older or newer versions cannot read. A stored cache
 * with another version is discarded.
 */
const formatVersion = 1;

interface CacheData {
    version: number;
    records: Partial<Record<string, Partial<Record<CacheKey, CacheRecord>>>>;
    fingerprints: Partial<Record<string, Fingerprint>>;
}

const filePrefix = "fs:";

function isCacheData(value: unknown): value is CacheData {
    return (
        typeof value === "object" &&
        value !== null &&
        "version" in value &&
        value.version === formatVersion &&
        "records" in value &&
        "fingerprints" in value
    );
}

/**
 * A cache stored in a folder on the filesystem, persistent between runs.
 *
 * Resources in the `fs:` namespace (e.g. `fs:docs/foo.md`) are files and are
 * considered modified when the file is newer than the record. Resources in
 * any other namespace are considered modified when the fingerprint set with
 * `setFingerprint()` changes.
 *
 * @internal
 */
export class FileSystemCache extends BaseCache {
    private readonly filePath: string;
    private readonly graph = new DependencyGraph();
    private data: Promise<CacheData> | null = null;

    /**
     * @param cacheFolder - The folder to store the cache in.
     */
    public constructor(cacheFolder: string) {
        super();
        this.filePath = path.join(cacheFolder, "cache.json");
    }

    public async get<K extends CacheKey>(
        resource: string,
        key: K,
        options: CacheGetOptions = {},
    ): Promise<CacheValue<K> | undefined> {
        const { deep = false } = options;
        const data = await this.load();
        const record = data.records[resource]?.[key];
        if (!record) {
            return undefined;
        }
        const dependencies = deep
            ? this.graph.getDependencies(resource, { recursive: true })
            : [];
        const modified = await Promise.all(
            [resource, ...dependencies].map((it) => this.getModified(data, it)),
        );
        const stale = modified.some((it) => it > record.timestamp);
        return stale ? undefined : (record.value as CacheValue<K>);
    }

    public async flush(filter: CacheFlushFilter = {}): Promise<void> {
        const { resource, key } = filter;
        const data = await this.load();
        if (resource === undefined && key === undefined) {
            data.records = {};
            data.fingerprints = {};
            this.graph.clear();
            return;
        }
        const resources =
            resource === undefined ? Object.keys(data.records) : [resource];
        for (const it of resources) {
            if (key === undefined) {
                /* eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- records are keyed by resource */
                delete data.records[it];
            } else {
                delete data.records[it]?.[key];
            }
            this.updateDependencies(data, it);
        }
    }

    public async setFingerprint(
        resource: string,
        fingerprint: string,
    ): Promise<void> {
        const data = await this.load();
        if (data.fingerprints[resource]?.fingerprint !== fingerprint) {
            data.fingerprints[resource] = { fingerprint, modified: Date.now() };
        }
    }

    public async getDependencies(
        resource: string,
        options?: DependencyLookupOptions,
    ): Promise<string[]> {
        await this.load();
        return this.graph.getDependencies(resource, options);
    }

    public async getDependents(
        resource: string,
        options?: DependencyLookupOptions,
    ): Promise<string[]> {
        await this.load();
        return this.graph.getDependents(resource, options);
    }

    /**
     * Write the cache to the filesystem.
     */
    public async save(): Promise<void> {
        const data = await this.load();
        await fs.mkdir(path.dirname(this.filePath), { recursive: true });
        await fs.writeFile(this.filePath, JSON.stringify(data), "utf8");
    }

    public async set<K extends CacheKey>(
        resource: string,
        key: K,
        value: CacheValue<K>,
        timestamp: number = Date.now(),
    ): Promise<void> {
        const data = await this.load();
        const records = data.records[resource] ?? {};
        records[key] = { value, timestamp };
        data.records[resource] = records;
        this.updateDependencies(data, resource);
    }

    private load(): Promise<CacheData> {
        this.data ??= this.read();
        return this.data;
    }

    private async read(): Promise<CacheData> {
        let data: CacheData = {
            version: formatVersion,
            records: {},
            fingerprints: {},
        };
        try {
            const content = await fs.readFile(this.filePath, "utf8");
            const parsed: unknown = JSON.parse(content);
            if (isCacheData(parsed)) {
                data = parsed;
            }
        } catch {
            /* a missing or unreadable cache is the same as an empty cache, as
             * is a cache stored in another version of the format */
        }
        for (const resource of Object.keys(data.records)) {
            this.updateDependencies(data, resource);
        }
        return data;
    }

    /**
     * Update the dependency graph to match the `dependencies` record stored
     * for a resource.
     */
    private updateDependencies(data: CacheData, resource: string): void {
        const record = data.records[resource]?.dependencies;
        if (record) {
            this.graph.set(resource, record.value as string[]);
        } else {
            this.graph.delete(resource);
        }
    }

    /**
     * Get the time a resource was last modified. A resource which cannot be
     * found (or is not a file) is always considered modified.
     */
    private async getModified(
        data: CacheData,
        resource: string,
    ): Promise<number> {
        if (!resource.startsWith(filePrefix)) {
            return data.fingerprints[resource]?.modified ?? Infinity;
        }
        try {
            const stat = await fs.stat(resource.slice(filePrefix.length));
            return stat.isFile() ? stat.mtimeMs : Infinity;
        } catch {
            return Infinity;
        }
    }
}
