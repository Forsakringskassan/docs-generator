function checkLayout(nav: HTMLElement): void {
    const list = nav.querySelector(".docs-topnav__list");
    if (!list) {
        return;
    }

    // Flexbox reserves space for the toolbar and gap. Try the full menu
    // first, then hide the shortcut before falling back to the mobile menu.
    const { classList } = document.body;
    classList.remove("is-mobile", "hide-search-shortcut");

    const width = list.getBoundingClientRect().width;
    if (width > nav.getBoundingClientRect().width) {
        classList.add("hide-search-shortcut");
        if (width > nav.getBoundingClientRect().width) {
            classList.add("is-mobile");
            return;
        }
    }

    const toggle = document.querySelector<HTMLInputElement>("#mobile-toggle");
    if (toggle) {
        toggle.checked = false;
    }
}

/** Measures the header on initial layout, font load, resize and navigation. */
export function headerLayoutDetector(): void {
    function updateLayout(): void {
        const currentNav = document.querySelector<HTMLElement>("#docs-topnav");
        if (currentNav) {
            checkLayout(currentNav);
        }
    }

    if (!document.querySelector(".docs-page-header")) {
        return;
    }

    updateLayout();
    document.documentElement.classList.remove("loading");
    void document.fonts.ready.then(updateLayout);
    new ResizeObserver(updateLayout).observe(document.documentElement);
    window.addEventListener("docs:navigation", updateLayout);
}
