import { type Processor } from "./processor";
import { type ProcessorStage } from "./processor-stage";

export type SortableProcessor = Pick<Processor, "name"> & {
    before: readonly string[];
    after: readonly string[];
    enabled?: boolean;
};

export interface SortProcessorsOptions {
    /** Virtual stages to run in order (defaults to all stages) */
    stages?: readonly ProcessorStage[];
}

interface DependencyGraph {
    edges: Map<string, Set<string>>;
    inDegree: Map<string, number>;
}

const VIRTUAL_STAGES: readonly ProcessorStage[] = [
    "generate-docs",
    "generate-nav",
    "assets",
    "render",
];

function isVirtualStage(name: string): name is ProcessorStage {
    return (VIRTUAL_STAGES as readonly string[]).includes(name);
}

function ensureNode(graph: DependencyGraph, id: string): void {
    if (graph.edges.has(id)) {
        return;
    }
    graph.edges.set(id, new Set());
    graph.inDegree.set(id, 0);
}

function addEdge(graph: DependencyGraph, from: string, to: string): void {
    if (from === to) {
        return;
    }
    ensureNode(graph, from);
    ensureNode(graph, to);
    const targets = graph.edges.get(from);
    if (!targets || targets.has(to)) {
        return;
    }
    targets.add(to);
    graph.inDegree.set(to, (graph.inDegree.get(to) ?? 0) + 1);
}

function addProcessorDependencies(
    graph: DependencyGraph,
    proc: SortableProcessor,
    activeStages: ReadonlySet<ProcessorStage>,
    knownProcessors: ReadonlySet<string>,
): void {
    ensureNode(graph, proc.name);

    for (const target of proc.before) {
        if (isVirtualStage(target) && activeStages.has(target)) {
            addEdge(graph, proc.name, `${target}:start`);
        } else if (knownProcessors.has(target)) {
            addEdge(graph, proc.name, target);
        }
    }

    for (const target of proc.after) {
        if (isVirtualStage(target) && activeStages.has(target)) {
            addEdge(graph, `${target}:end`, proc.name);
        } else if (knownProcessors.has(target)) {
            addEdge(graph, target, proc.name);
        }
    }
}

/**
 * Sort normalized processors topologically based on `before` and `after`.
 * Unknown processor names and inactive virtual stages are ignored.
 *
 * @internal
 */
export function sortProcessors<T extends SortableProcessor>(
    processors: readonly T[],
    options?: SortProcessorsOptions,
): T[] {
    const stages = options?.stages ?? VIRTUAL_STAGES;
    const activeStages = new Set(stages);

    const enabled = processors.filter((p) => {
        if (p.enabled === false) {
            return false;
        }
        const stageDeps = [...p.before, ...p.after].filter(isVirtualStage);
        return (
            stageDeps.length === 0 || stageDeps.some((s) => activeStages.has(s))
        );
    });

    const processorMap = new Map(enabled.map((p) => [p.name, p]));
    const knownProcessors = new Set(processorMap.keys());

    const graph: DependencyGraph = {
        edges: new Map(),
        inDegree: new Map(),
    };

    for (let i = 0; i < stages.length; i++) {
        const current = stages[i];
        addEdge(graph, `${current}:start`, `${current}:end`);
        if (i >= stages.length - 1) {
            continue;
        }
        const next = stages[i + 1];
        addEdge(graph, `${current}:end`, `${next}:start`);
    }

    for (const proc of enabled) {
        addProcessorDependencies(graph, proc, activeStages, knownProcessors);
    }

    const queue = Array.from(graph.inDegree)
        .filter(([, degree]) => degree === 0)
        .map(([node]) => node);

    const sorted: T[] = [];
    let visitedCount = 0;

    while (queue.length > 0) {
        const current = queue.shift();
        if (!current) {
            continue;
        }
        visitedCount++;

        const proc = processorMap.get(current);
        if (proc) {
            sorted.push(proc);
        }

        const neighbors = graph.edges.get(current) ?? [];
        for (const neighbor of neighbors) {
            const nextDegree = (graph.inDegree.get(neighbor) ?? 0) - 1;
            graph.inDegree.set(neighbor, nextDegree);
            if (nextDegree === 0) {
                queue.push(neighbor);
            }
        }
    }

    if (visitedCount !== graph.edges.size) {
        const circular = Array.from(graph.inDegree)
            .filter(([node, degree]) => degree > 0 && processorMap.has(node))
            .map(([node]) => node);
        throw new Error(
            `Circular dependency detected among processors: ${circular.join(", ")}`,
        );
    }

    return sorted;
}
