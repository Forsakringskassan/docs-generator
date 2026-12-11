import { type ResourceTask } from "./assets";
import { type Document } from "./document";
import { type NavigationSection } from "./navigation";
import { type StateMap } from "./state-map";
import { type FileMatcher } from "./utils";
import { type VendorAsset } from "./vendor";

/**
 * @public
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- augmeted by other modules */
export interface TemplateData {
    /* augmented by processors */
}

/**
 * Template block renderer.
 *
 * - If you pass a filename the filename will be rendered with the templating engine.
 * - If you pass a function the returned markup will be injected into the rendered template.
 *
 * @public
 */
export type TemplateBlockRenderer<T> =
    { filename: string; data?: T } | { render(): string };

/**
 * Options for a template block.
 *
 * @public
 * @since %version%
 */
export interface TemplateBlockOptions {
    /**
     * Set this for a block with content that changes on every build, such as
     * the build time. Defaults to `false`.
     *
     * @remarks
     * As of %version% this setting is unused internally but it is recommended
     * to start setting this property for future versions.
     *
     * @public
     * @since %version%
     */
    readonly volatile?: boolean;
}

/**
 * @internal
 */
export interface TemplateBlockData<T> {
    container: string;
    id: string;
    renderer: TemplateBlockRenderer<T>;
    readonly volatile: boolean;
}

/**
 * @public
 */
export interface ProcessorContext {
    readonly docs: Document[];
    readonly vendors: VendorAsset[];
    readonly topnav: NavigationSection;
    readonly sidenav: NavigationSection;
    readonly resources: ResourceTask[];
    readonly outputFolder: string;

    setState<K extends keyof StateMap>(key: K, value: StateMap[K]): void;
    getState<K extends keyof StateMap>(key: K): StateMap[K] | null;

    addDocument(document: Document | Document[]): void;
    addVendorAsset(asset: VendorAsset | VendorAsset[]): void;

    /**
     * Add a new resource asset to be copied.
     *
     * @param dst - Destination directory relative to asset folder.
     * @param src - File or directory to copy.
     */
    addResource(dst: string, src: string): void;

    /**
     * Register additional source files or dependencies required by a document
     * (e.g. files imported by live examples).
     */
    addDependencies(filePath: string, files: Iterable<string>): void;
    /**
     * Get all registered dependencies for a document.
     */
    getDependencies(filePath: string): ReadonlySet<string>;

    /**
     * Add a new block to be rendered in the template.
     *
     * @param container - The template container to add the block to. The
     * container must exist in the template or nothing will be rendered.
     * @param id - A unique identifier for this block.
     * @param renderer - Describes how to render the block content.
     * @param options - Optional options for the block.
     */
    addTemplateBlock<T>(
        container: string,
        id: string,
        renderer: TemplateBlockRenderer<T>,
        options?: TemplateBlockOptions,
    ): void;

    /**
     * A `fileMatcher()` instance for finding imported examples.
     */
    readonly exampleFileMatcher: FileMatcher;

    /**
     * @internal
     */
    getAllTemplateBlocks(): Map<string, Array<TemplateBlockData<unknown>>>;

    /**
     * Tests if a template with name is present.
     *
     * @internal
     */
    hasTemplate(name: string): boolean;

    setTopNavigation(root: NavigationSection): void;
    setSideNavigation(root: NavigationSection): void;

    getAllTemplateData(): TemplateData & Record<string, unknown>;

    getTemplateData<K extends keyof TemplateData>(
        key: K,
    ): TemplateData[K] | undefined;
    getTemplateData<K extends keyof TemplateData>(
        key: K,
        defaultValue: TemplateData[K],
    ): TemplateData[K];
    getTemplateData(key: string): unknown;

    setTemplateData<K extends keyof TemplateData>(
        key: K,
        value: TemplateData[K],
    ): void;
    setTemplateData(key: string, value: unknown): void;

    /**
     * Log information to the user.
     */
    log(...args: unknown[]): void;

    /**
     * Log error to the user.
     *
     * The process will exit with a non-zero exit code after displaying one or more errors.
     */
    error(...args: unknown[]): void;
}
