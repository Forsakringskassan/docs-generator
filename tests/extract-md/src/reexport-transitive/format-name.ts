import { capitalize } from "./capitalize";

export function formatName(first: string, last: string): string {
    return `${capitalize(first)} ${capitalize(last)}`;
}
