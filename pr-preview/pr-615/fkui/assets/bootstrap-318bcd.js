"use strict";
(() => {
  // node_modules/@forsakringskassan/docs-generator/dist/runtime-bootstrap.mjs
  var svgNamespace = "http://www.w3.org/2000/svg";
  function sanitize(value) {
    return value.replaceAll(/[^a-z-]+/g, "");
  }
  var Icon = class extends HTMLElement {
    static get observedAttributes() {
      return ["name"];
    }
    svg = document.createElementNS(svgNamespace, "svg");
    use = document.createElementNS(svgNamespace, "use");
    connectedCallback() {
      this.svg.setAttribute("focusable", "false");
      this.svg.setAttribute("aria-hidden", "true");
      this.svg.append(this.use);
      this.append(this.svg);
      this.updateIcon();
    }
    attributeChangedCallback() {
      this.updateIcon();
    }
    updateIcon() {
      const name = this.getAttribute("name");
      if (name) {
        this.use.setAttribute("href", `#docs-icon-${sanitize(name)}`);
      } else {
        this.use.toggleAttribute("href", false);
      }
    }
  };
  var components = {
    icon: Icon
  };
  for (const [name, component] of Object.entries(components)) {
    customElements.define(`docs-${name}`, component);
  }
  function forceReflow(element) {
    element.style.display = "none";
    element.offsetHeight;
    element.style.removeProperty("display");
  }
  function closeNested(event) {
    if (!event) {
      return;
    }
    const targetDetails = event;
    if (targetDetails.tagName !== "DETAILS") {
      return;
    }
    if (targetDetails.open) {
      return;
    }
    const openChildren = targetDetails.querySelectorAll("details[open]");
    openChildren.forEach((child) => {
      child.removeAttribute("open");
    });
    const parentList = targetDetails.closest("ul");
    if (!parentList) {
      return;
    }
    forceReflow(parentList);
  }
  function initCloseDetailMenu() {
    const mobileNav = document.querySelector(
      ".docs-mobile-nav-wrapper"
    );
    if (!mobileNav) {
      return;
    }
    mobileNav.addEventListener(
      "toggle",
      ({ target }) => {
        closeNested(target);
      },
      {
        capture: true
      }
    );
  }
  function parsePx(value, defaultValue) {
    const parsed = Number(value.replace("px", ""));
    if (Number.isNaN(parsed)) {
      return defaultValue;
    }
    return parsed;
  }
  function getContentWidth(header) {
    const style = window.getComputedStyle(header);
    const headerPaddingLeft = parsePx(style.paddingLeft, 0);
    const headerPaddingRight = parsePx(style.paddingRight, 0);
    const { width } = header.getBoundingClientRect();
    return width - (headerPaddingLeft + headerPaddingRight);
  }
  function getTopnavMaxWidht(right) {
    const rightSlot = right.querySelector(".docs-page-header__right-slot");
    const rightSlotWidth = rightSlot ? rightSlot.getBoundingClientRect().width : 0;
    const rightWidth = right.getBoundingClientRect().width;
    const rightStyle = getComputedStyle(right);
    const rightGap = parsePx(rightStyle.gap, 0);
    return rightWidth - rightSlotWidth - rightGap;
  }
  function getMenuItemsWidth(items) {
    if (items.length === 0) {
      return 0;
    }
    const totalItemsWidth = items.reduce(
      (total, item) => total + item.scrollWidth,
      0
    );
    const parent = items[0].parentElement;
    let totalGapWidth = 0;
    if (parent) {
      const parentStyle = getComputedStyle(parent);
      const itemGap = parsePx(parentStyle.columnGap || parentStyle.gap, 0);
      totalGapWidth = itemGap * (items.length - 1);
    }
    return totalItemsWidth + totalGapWidth;
  }
  function setMenuItemVisibility(items, visible) {
    const visibility = visible ? "visible" : "hidden";
    for (const item of items) {
      item.style.visibility = visibility;
    }
  }
  function checkLayout(nav) {
    const header = document.querySelector(
      "header .docs-page-header"
    );
    const left = document.querySelector(".docs-page-header__left");
    const right = document.querySelector(
      ".docs-page-header__right"
    );
    const menuItems = Array.from(
      nav.querySelectorAll(".docs-topnav__item")
    );
    header.classList.remove("is-multi-row", "is-single-row");
    document.body.classList.remove("is-mobile");
    setMenuItemVisibility(menuItems, true);
    const leftWidth = left.getBoundingClientRect().width;
    const rightWidth = right.getBoundingClientRect().width;
    const headerWidth = getContentWidth(header);
    const headerStyle = getComputedStyle(header);
    const headerGap = parsePx(headerStyle.gap, 0);
    const totalNeeded = leftWidth + headerGap + rightWidth;
    const headerFit = totalNeeded <= headerWidth;
    header.classList.toggle("is-multi-row", !headerFit);
    header.classList.toggle("is-single-row", headerFit);
    if (headerFit) {
      return;
    }
    const topnavMaxWidth = getTopnavMaxWidht(right);
    const topnavWidth = getMenuItemsWidth(menuItems);
    const topnavFit = topnavWidth < topnavMaxWidth;
    document.body.classList.toggle("is-mobile", !topnavFit);
    setMenuItemVisibility(menuItems, topnavFit);
  }
  async function loadHeaderFonts(header) {
    const fonts = /* @__PURE__ */ new Map();
    const walker = document.createTreeWalker(header, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const element = node.parentElement;
      if (!text || !element?.getClientRects().length) {
        continue;
      }
      const style = getComputedStyle(element);
      const font = style.font || `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      fonts.set(font, (fonts.get(font) ?? "") + text);
    }
    await Promise.allSettled(
      Array.from(fonts, ([font, text]) => document.fonts.load(font, text))
    );
  }
  function headerLayoutDetector() {
    function updateLayout() {
      const currentNav = document.querySelector("#docs-topnav");
      if (currentNav) {
        checkLayout(currentNav);
      }
    }
    const header = document.querySelector(".docs-page-header");
    if (!header) {
      return;
    }
    void loadHeaderFonts(header).then(() => {
      updateLayout();
      document.documentElement.classList.remove("loading");
      new ResizeObserver(updateLayout).observe(document.body);
      window.addEventListener("docs:navigation", updateLayout);
    });
  }
  function setup() {
    if (!document.querySelector("#docs-topnav")) {
      return;
    }
    headerLayoutDetector();
    initCloseDetailMenu();
  }
  if (document.readyState === "loading") {
    document.addEventListener("readystatechange", setup, { once: true });
  } else {
    setup();
  }
  function hasCookie(name) {
    return document.cookie.split("; ").some((row) => row.startsWith(`${name}=`));
  }
  function setCookie(name) {
    const expires = new Date(Date.now() + 1e3 * 60 * 60 * 24 * 400);
    document.cookie = `${name}=;expires=${expires.toString()};path=/`;
  }
  function onCookieChoice(event) {
    if (!(event.target instanceof Element)) {
      return;
    }
    const choice = event.target.closest(
      ".cookie-warning :is(#consent-all-button, #consent-functional-button)"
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
  function initCookieWarning() {
    try {
      if (hasCookie("doc-hide-cookie-warning")) {
        return;
      }
    } catch {
      return;
    }
    document.documentElement.classList.add("docs-show-cookie-warning");
    document.addEventListener("click", onCookieChoice);
  }
  function onContentReady(callback) {
    const { readyState } = document;
    if (readyState === "complete" || readyState === "interactive") {
      queueMicrotask(callback);
    } else {
      document.addEventListener("DOMContentLoaded", callback);
    }
  }
  function hasCookie2(name) {
    return document.cookie.split("; ").some((row) => row.startsWith(`${name}=`));
  }
  function withCookieConsent(callback) {
    onContentReady(() => {
      if (!document.querySelector(".cookie-warning")) {
        callback();
        return;
      }
      if (!navigator.cookieEnabled) {
        return;
      }
      if (hasCookie2("doc-cookie-consent")) {
        callback();
        return;
      }
      const registeredUrl = window.location.href;
      window.addEventListener(
        "doc-cookie-consent",
        () => {
          if (window.location.href === registeredUrl) {
            callback();
          }
        },
        {
          once: true
        }
      );
    });
  }
  window.withCookieConsent = withCookieConsent;
  initCookieWarning();
})();
