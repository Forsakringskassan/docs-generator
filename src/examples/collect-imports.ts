import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "@vue/compiler-sfc";
import ts from "typescript";

interface ProjectContext {
    options: ts.CompilerOptions;
    resolutionCache: ts.ModuleResolutionCache;
}

/**
 * Kontrollerar om det klassiska TypeScript Compiler API:et (TS \<= 6.x) är tillgängligt.
 * I TypeScript 7.0 togs detta API bort till förmån för nya moduler i 7.1+ (typescript/sync).
 */
function assertLegacyTsApiAvailable(): void {
    const isSupported =
        typeof ts.preProcessFile === "function" &&
        typeof ts.resolveModuleName === "function" &&
        typeof ts.findConfigFile === "function";

    if (!isSupported) {
        throw new Error(
            `TypeScript ${ts.version} saknar det klassiska Compiler API:et (preProcessFile/resolveModuleName). ` +
                "Uppdatera collectLocalImports till det nya TypeScript 7.1+ API:et (typescript/sync).",
        );
    }
}

/**
 * Cachad TypeScript-konfiguration och moduluppslagning per arbetskatalog (cwd),
 * så att tsconfig.json bara läses och parsas en gång under bygget.
 */
const projectContextCache = new Map<string, ProjectContext>();

/**
 * Cachade direkta beroenden (färdig-resolvade absoluta sökvägar) per filväg,
 * så att varje unik fil bara parsas med Vue/TS en gång under bygget.
 */
const directDependenciesCache = new Map<string, string[]>();

/**
 * Hämtar eller skapar TypeScript-inställningar och en inbyggd modulcache för given katalog.
 */
function getProjectContext(cwd: string): ProjectContext {
    const cached = projectContextCache.get(cwd);
    if (cached) {
        return cached;
    }

    const configPath = ts.findConfigFile(
        cwd,
        (fileName) => ts.sys.fileExists(fileName),
        "tsconfig.json",
    );

    const options = configPath
        ? ts.parseJsonConfigFileContent(
              ts.readConfigFile(configPath, (fileName) =>
                  ts.sys.readFile(fileName),
              ).config,
              ts.sys,
              path.dirname(configPath),
          ).options
        : { moduleResolution: ts.ModuleResolutionKind.Bundler };

    const resolutionCache = ts.createModuleResolutionCache(
        cwd,
        (fileName) => fileName,
        options,
    );

    const context = { options, resolutionCache };
    projectContextCache.set(cwd, context);
    return context;
}

/**
 * Plockar ut <script>- och \<script setup\>-blocken ur en .vue-fil.
 * För övriga filtyper returneras filinnehållet oförändrat.
 */
function extractScriptContent(filePath: string, content: string): string {
    if (!filePath.endsWith(".vue")) {
        return content;
    }

    const { descriptor } = parse(content, { filename: filePath });
    return [descriptor.script?.content, descriptor.scriptSetup?.content]
        .filter(Boolean)
        .join("\n");
}

/**
 * Läser en fil och returnerar dess direkt importerade lokala filsökvägar.
 * Resultatet sparas i directDependenciesCache för att undvika upprepad fil-I/O och parsning.
 */
function getDirectDependencies(
    filePath: string,
    context: ProjectContext,
): string[] {
    const cached = directDependenciesCache.get(filePath);
    if (cached) {
        return cached;
    }

    /* Hoppa över filer som inte kan innehålla TypeScript- eller Vue-importer (t.ex. .css, .json) */
    if (!/\.(?:vue|ts|tsx|mts|cts)$/.test(filePath)) {
        directDependenciesCache.set(filePath, []);
        return [];
    }

    const rawContent = readFileSync(filePath, "utf8");
    const scriptContent = extractScriptContent(filePath, rawContent);

    /* Använd TypeScripts snabba skanner för att hitta alla imports/exports (inklusive type-only) */
    const { importedFiles } = ts.preProcessFile(scriptContent, true, true);
    const dependencies: string[] = [];

    for (const { fileName: specifier } of importedFiles) {
        /* TypeScript förstår inte .vue-filer inbyggt, så lokala .vue-importer löses direkt */
        if (specifier.endsWith(".vue") && specifier.startsWith(".")) {
            const vuePath = path.resolve(path.dirname(filePath), specifier);
            if (existsSync(vuePath)) {
                dependencies.push(vuePath);
            }
            continue;
        }

        /* Låt TypeScript lösa sökvägen (relativa filer, index.ts, tsconfig paths etc.) */
        const { resolvedModule } = ts.resolveModuleName(
            specifier,
            filePath,
            context.options,
            ts.sys,
            context.resolutionCache,
        );

        if (resolvedModule && !resolvedModule.isExternalLibraryImport) {
            dependencies.push(path.resolve(resolvedModule.resolvedFileName));
        }
    }

    directDependenciesCache.set(filePath, dependencies);
    return dependencies;
}

/**
 * Samlar rekursivt in alla lokala filberoenden (inklusive rena typfiler)
 * utifrån en lista av startfiler.
 */
export function collectLocalImports(
    entryFiles: Iterable<string>,
    cwd: string = process.cwd(),
): Set<string> {
    assertLegacyTsApiAvailable();

    const collected = new Set<string>();
    const queue = Array.from(entryFiles, (file) => path.resolve(cwd, file));
    const context = getProjectContext(cwd);

    while (queue.length > 0) {
        const currentFile = queue.pop();
        if (!currentFile) {
            continue;
        }

        const relPath = path.relative(cwd, currentFile).replaceAll("\\", "/");

        /* Ignorera filer utanför projektroten, i node_modules, redan besökta eller saknade filer */
        if (
            relPath.startsWith("..") ||
            relPath.includes("node_modules/") ||
            collected.has(relPath) ||
            !existsSync(currentFile)
        ) {
            continue;
        }

        collected.add(relPath);

        /* Lägg till filens direkta beroenden i kön för att följa transitiva importer */
        queue.push(...getDirectDependencies(currentFile, context));
    }

    return collected;
}
