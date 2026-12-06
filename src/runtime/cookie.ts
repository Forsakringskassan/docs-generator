function hasCookie(name: string): boolean {
    return document.cookie
        .split("; ")
        .some((row) => row.startsWith(`${name}=`));
}

function setCookie(name: string): void {
    const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 400);
    /* eslint-disable-next-line unicorn/no-document-cookie -- technical debt */
    document.cookie = `${name}=;expires=${expires.toString()};path=/`;
}

function onCookieChoice(event: MouseEvent): void {
    if (!(event.target instanceof Element)) {
        return;
    }
    const choice = event.target.closest(
        ".cookie-warning :is(#consent-all-button, #consent-functional-button)",
    );
    if (!choice) {
        return;
    }

    setCookie("doc-hide-cookie-warning");
    document.documentElement.classList.remove("docs-show-cookie-warning");
    document.removeEventListener("click", onCookieChoice);
    if (choice.id !== "consent-all-button") {
        return;
    }
    setCookie("doc-cookie-consent");
    window.dispatchEvent(new Event("doc-cookie-consent"));
}

export function initCookieWarning(): void {
    try {
        if (hasCookie("doc-hide-cookie-warning")) {
            return;
        }
    } catch {
        // Sandboxed documents can deny access to document.cookie.
        return;
    }

    document.documentElement.classList.add("docs-show-cookie-warning");
    document.addEventListener("click", onCookieChoice);
}
