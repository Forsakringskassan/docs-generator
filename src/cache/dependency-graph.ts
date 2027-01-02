/**
 * Options for dependency lookups.
 *
 * @public
 * @since %version%
 */
export interface DependencyLookupOptions {
    /**
     * When enabled the lookup includes indirect dependencies (or dependents),
     * i.e. the dependencies of each dependency.
     */
    recursive?: boolean;
}

function addEdge(
    edges: Map<string, Set<string>>,
    from: string,
    to: string,
): void {
    const existing = edges.get(from);
    if (existing) {
        existing.add(to);
    } else {
        edges.set(from, new Set([to]));
    }
}

function removeEdge(
    edges: Map<string, Set<string>>,
    from: string,
    to: string,
): void {
    const existing = edges.get(from);
    if (!existing) {
        return;
    }
    existing.delete(to);
    if (existing.size === 0) {
        edges.delete(from);
    }
}

function lookup(
    edges: Map<string, Set<string>>,
    resource: string,
    options: DependencyLookupOptions,
): string[] {
    const { recursive = false } = options;
    const direct = edges.get(resource) ?? new Set<string>();
    if (!recursive) {
        return Array.from(direct);
    }
    const found = new Set<string>();
    const visit = (current: string): void => {
        const next = edges.get(current) ?? new Set<string>();
        for (const it of next) {
            if (it === resource || found.has(it)) {
                continue;
            }
            found.add(it);
            visit(it);
        }
    };
    visit(resource);
    return Array.from(found);
}

/**
 * Keeps track of which resources depends on which other resources and allows
 * both forward lookups (the dependencies of a resource) and reverse lookups
 * (the resources depending on a resource).
 *
 * @internal
 */
export class DependencyGraph {
    private readonly dependencies = new Map<string, Set<string>>();
    private readonly dependents = new Map<string, Set<string>>();

    /**
     * Set the direct dependencies of a resource. Replaces any dependencies
     * previously set for the same resource.
     */
    public set(resource: string, dependencies: string[]): void {
        this.delete(resource);
        for (const dependency of dependencies) {
            addEdge(this.dependencies, resource, dependency);
            addEdge(this.dependents, dependency, resource);
        }
    }

    /**
     * Remove the dependencies of a resource. Other resources depending on this
     * resource are left intact.
     */
    public delete(resource: string): void {
        const dependencies = this.dependencies.get(resource) ?? new Set();
        for (const dependency of dependencies) {
            removeEdge(this.dependents, dependency, resource);
        }
        this.dependencies.delete(resource);
    }

    /**
     * Remove all dependencies for all resources.
     */
    public clear(): void {
        this.dependencies.clear();
        this.dependents.clear();
    }

    /**
     * Get the resources a resource depends on.
     *
     * The result never includes the resource itself.
     */
    public getDependencies(
        resource: string,
        options: DependencyLookupOptions = {},
    ): string[] {
        return lookup(this.dependencies, resource, options);
    }

    /**
     * Get the resources depending on a resource.
     *
     * The result never includes the resource itself.
     */
    public getDependents(
        resource: string,
        options: DependencyLookupOptions = {},
    ): string[] {
        return lookup(this.dependents, resource, options);
    }
}
