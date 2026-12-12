import { initCloseDetailMenu } from "./close-all-details";
import { headerLayoutDetector } from "./header-layout-detector";

function setup(): void {
    if (!document.querySelector("#docs-topnav")) {
        return;
    }

    headerLayoutDetector();
    initCloseDetailMenu();
}

// The header is parsed at "interactive", before deferred modules finish loading.
if (document.readyState === "loading") {
    document.addEventListener("readystatechange", setup, { once: true });
} else {
    setup();
}
