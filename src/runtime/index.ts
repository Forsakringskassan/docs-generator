import { toggleMarkup } from "./code-preview";
import "./component";
import "./mermaid";
import "./navigation";
import "./table-of-contents";
import "./version-banner";
import "./topnav";
import "./tabs";
import "./tabs-overflow";

export {
    type MOTDApi,
    type MOTDMessage,
    motdProxy as motd,
} from "./motd/motd-proxy";
export { onContentReady } from "./on-content-ready";

declare global {
    interface Window {
        toggleMarkup(element: HTMLElement): void;
    }
}

/* eslint-disable-next-line unicorn/no-global-object-property-assignment -- technical debt */
window.toggleMarkup = toggleMarkup;
