import type { App } from "vue";
import type { A } from "./a";
import { type B } from "./b";
import { value } from "./value";

export type { C } from "./c";

export const x: [A | B | App | null, string] = [null, value.v];
