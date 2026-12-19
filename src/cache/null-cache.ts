import { BaseCache } from "./base-cache";

/**
 * A cache which never stores anything, i.e. every lookup is a cache miss.
 *
 * @internal
 */
export class NullCache extends BaseCache {
    public get(): Promise<undefined> {
        return Promise.resolve(undefined);
    }

    public flush(): Promise<void> {
        return Promise.resolve();
    }

    public setFingerprint(): Promise<void> {
        return Promise.resolve();
    }

    public getDependencies(): Promise<string[]> {
        return Promise.resolve([]);
    }

    public getDependents(): Promise<string[]> {
        return Promise.resolve([]);
    }

    public set(): Promise<void> {
        return Promise.resolve();
    }
}
