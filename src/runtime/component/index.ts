import { Icon } from "./icon";

const components = {
    icon: Icon,
} as const;

for (const [name, component] of Object.entries(components)) {
    customElements.define(`docs-${name}`, component);
}
