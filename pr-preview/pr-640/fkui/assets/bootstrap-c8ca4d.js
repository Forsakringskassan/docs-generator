"use strict";
(() => {
  // node_modules/@forsakringskassan/docs-generator/dist/runtime-bootstrap.mjs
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
  function checkLayout(nav) {
    const list = nav.querySelector(".docs-topnav__list");
    if (!list) {
      return;
    }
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
    const toggle = document.querySelector("#mobile-toggle");
    if (toggle) {
      toggle.checked = false;
    }
  }
  function headerLayoutDetector() {
    function updateLayout() {
      const currentNav = document.querySelector("#docs-topnav");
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
  function onContentReady(callback) {
    const { readyState } = document;
    if (readyState === "complete" || readyState === "interactive") {
      queueMicrotask(callback);
    } else {
      document.addEventListener("DOMContentLoaded", callback);
    }
  }
  function hasCookie(name) {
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
      if (hasCookie("doc-cookie-consent")) {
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
})();
