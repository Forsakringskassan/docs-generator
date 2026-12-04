import fs from "node:fs/promises";
import path from "node:path/posix";
import { fileURLToPath } from "node:url";
import { compileSassString } from "../sass";
import { getFingerprint, getIntegrity } from "../utils";
import { type AssetInfo } from "./asset-info";

/**
 * @internal
 */
export interface BundledFonts {
    inter: boolean;
    jetbrainsMono: boolean;
}

/**
 * @internal
 */
export async function compileStyle(
    assetFolder: string,
    name: string,
    src: string | URL,
    fonts: BundledFonts,
): Promise<AssetInfo> {
    try {
        const outfile = path.join("temp", `asset-${name}.css`);
        const filePath = typeof src === "string" ? src : fileURLToPath(src);

        await compileSassString(outfile, filePath);
        const compiled = await fs.readFile(outfile, "utf8");
        const content = compiled.replaceAll(
            /\/\*! docs-generator-font:(inter|jetbrains-mono):start \*\/[\s\S]*?\/\*! docs-generator-font:\1:end \*\//gu,
            (block, name: string) => {
                const enabled =
                    name === "inter" ? fonts.inter : fonts.jetbrainsMono;
                return enabled ? block : "";
            },
        );
        if (content !== compiled) {
            await fs.writeFile(outfile, content, "utf8");
        }
        const fingerprint = getFingerprint(content);
        const integrity = getIntegrity(content);
        const filename = `${name}-${fingerprint}.css`;
        const dst = path.join(assetFolder, filename);
        await fs.rename(outfile, dst);
        const stat = await fs.stat(dst);
        return {
            name,
            filename,
            publicPath: `./assets/${filename}`,
            integrity,
            format: "stylesheet",
            size: stat.size,
            type: "css",
        };
    } catch (err) {
        /* eslint-disable-next-line no-console -- expected to log */
        console.error(err);
        throw new Error(`Failed to compile style "${name}"`, { cause: err });
    }
}
