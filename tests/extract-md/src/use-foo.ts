import { type Bar } from "./bar";
import { type Foo } from "./foo";

export function useFoo(bar?: Bar): Foo {
    return {
        name: bar?.name ?? "World",
    };
}
