/// <reference types="@sidvind/rollup-plugin-worker/dist/client-types" />

export { type CompileOptions, type ResourceTask } from "./assets";
export { availableProcessors } from "./available-processors";
export {
    type Cache,
    type CacheFlushFilter,
    type CacheGetOptions,
    type CacheKey,
    type CacheProperties,
    type CacheValue,
    type DependencyLookupOptions,
    type Serializable,
    fileResource,
} from "./cache";
export { defineSources } from "./define-sources";
export {
    type ComponentAttribute,
    type Document,
    type DocumentBadge,
    type DocumentOutline,
    type DocumentOutlineEntry,
    type DocumentPage,
    type DocumentPartial,
    type DocumentPartialReference,
    type FileInfo,
    type NormalizedDocumentAttributes,
} from "./document";
export {
    type FileReader,
    type FileReaderFactory,
    type FileReaderOptions,
    type PartialFile,
    type SourceFiles,
    frontMatterFileReader,
    navigationFileReader,
    partialFileReader,
    vueFileReader,
} from "./file-reader";
export type * from "./file-reader/vue-file-reader/component-api";
export {
    type GeneratorOptions,
    type GeneratorSiteOptions,
    Generator,
} from "./generator";
export { type LinkResolver } from "./link-resolver";
export { type Manifest } from "./manifest";
export { type MatomoOptions, matomoProcessor } from "./matomo";
export {
    type NavigationLeaf,
    type NavigationNode,
    type NavigationSection,
} from "./navigation";
export { type PackageJson } from "./package-json";
/* eslint-disable @typescript-eslint/no-deprecated -- re-exporting deprecated types for backwards compatibility */
export {
    type Processor,
    type ProcessorDependency,
    type ProcessorDescriptor,
    type ProcessorHandler,
    type ProcessorHook,
    type ProcessorOptions,
    type ProcessorRuntime,
    type ProcessorTarget,
} from "./processor";
/* eslint-enable @typescript-eslint/no-deprecated */
export {
    type ProcessorContext,
    type TemplateBlockData,
    type TemplateBlockOptions,
    type TemplateBlockRenderer,
    type TemplateData,
} from "./processor-context";
export { processorRuntimeName } from "./processor-runtime-name";
export { type ProcessorStage } from "./processor-stage";
export {
    type ApiExtractorProcessorOptions,
    type ExtractExamplesOptions,
    type ExtractMarkdownOptions,
    type ExtractedDocsMetadata,
    type ExtractedDocsModule,
    type MOTDOptions,
    type ManifestProcessorOptions,
    type PlaygroundProcessorEntry,
    type PlaygroundProcessorOptions,
    type SelectableVersionProcessorOptions,
    type SourceUrlProcessorOptions,
    type TopnavEntry,
    type VersionProcessorOptions,
    apiExtractorProcessor,
    cookieProcessor,
    extractExamplesProcessor,
    extractMarkdownProcessor,
    htmlRedirectProcessor,
    manifestProcessor,
    motdProcessor,
    playgroundProcessor,
    redirectFileProcessor,
    selectableVersionProcessor,
    sourceUrlProcessor,
    topnavProcessor,
    versionBannerProcessor, // eslint-disable-line @typescript-eslint/no-deprecated -- intentional, we still want to export it
    versionProcessor,
} from "./processors";
export { searchProcessor } from "./search";
export { livereloadProcessor } from "./serve";
export { type SetupOptions } from "./setup-options";
export { type StateMap } from "./state-map";
export {
    type AttributeTable,
    type AttributeValue,
    type FileMatcher,
    type PrettyError,
    hasPrettyError,
    isRelease,
} from "./utils";
export {
    type VendorAsset,
    type VendorDefinition,
    type VendorDefinitionDescriptor,
} from "./vendor";
