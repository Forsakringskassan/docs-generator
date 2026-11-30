import { type Plugin } from "esbuild";

const pluginName = "docs:dependency-tracker";

function isNodeModule(filePath: string): boolean {
    const normalized = filePath.replaceAll("\\", "/");
    return (
        normalized.includes("/node_modules/") ||
        normalized.startsWith("node_modules/")
    );
}

/**
 * Tracks local file dependencies imported by example code while ignoring
 * packages in `node_modules` and virtual modules.
 */
export function dependencyTrackerPlugin(dependencies: Set<string>): Plugin {
    return {
        name: pluginName,
        setup(build) {
            build.onLoad({ filter: /.*/, namespace: "file" }, (args) => {
                const cleanPath = args.path.split("?", 1)[0];
                if (!isNodeModule(cleanPath)) {
                    dependencies.add(cleanPath);
                }

                return null;
            });
        },
    };
}
