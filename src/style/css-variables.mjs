import { highlightTextColor } from "./syntax-highlighting.mjs";

export default {
    "*": {
        description: "Global styling, e.g. default values.",
        variables: {
            // Surfaces and borders
            "background-color": {
                description: "Default background color.",
                type: "color",
                value: "Canvas",
            },
            "subtle-surface": {
                description: "Shared surface color for feedback backgrounds.",
                type: "color",
                mixName: "Subtle surface",
                value: "color-mix(in srgb, Canvas 98%, CanvasText)",
            },
            "secondary-surface": {
                description:
                    "Shared surface color for status badges and details.",
                type: "color",
                mixName: "Secondary surface",
                value: "color-mix(in srgb, Canvas 96%, CanvasText)",
            },
            "tertiary-surface": {
                description:
                    "Shared surface color for component badges, the footer and checkerboard examples.",
                type: "color",
                mixName: "Tertiary surface",
                value: "color-mix(in srgb, Canvas 92%, CanvasText)",
            },
            "subtle-border": {
                description: "Subtle border color.",
                type: "color",
                mixName: "Subtle border",
                value: "color-mix(in srgb, var(--docs-secondary-surface) 92%, CanvasText)",
            },
            "border-color": {
                description: "Standard border color.",
                type: "color",
                mixName: "Standard border",
                value: "color-mix(in srgb, Canvas 84%, CanvasText)",
            },

            "subtle-overlay": {
                description: "Translucent highlight for loading placeholders.",
                type: "color",
                mixName: "Subtle overlay",
                value: "color-mix(in srgb, CanvasText 8%, transparent)",
            },

            // Text and links
            "text-color-default": {
                description: "Default text color for regular text.",
                type: "color",
                value: "CanvasText",
            },
            "text-color-discrete": {
                description: "Default color for secondary text.",
                type: "color",
                mixName: "Secondary text",
                value: "color-mix(in srgb, CanvasText 64%, Canvas)",
            },
            "text-color-link": {
                description: "Link text color.",
                type: "color",
                value: "LinkText",
            },
            "text-color-link-hover": {
                description: "Link text color on hover.",
                type: "color",
                value: "var(--docs-text-color-default)",
            },

            // Status colors
            "info-color": {
                description: "Default info color.",
                type: "color",
                value: "AccentColor",
            },
            "info-background": {
                description: "Default info background.",
                type: "color",
                value: "var(--docs-subtle-surface)",
            },
            "warning-base-color": {
                description: "Base color for warning feedback.",
                type: "color",
                value: "#ffbe10",
            },
            "warning-color": {
                description: "Default warning border color.",
                type: "color",
                mixName: "Warning border",
                value: "light-dark(var(--docs-warning-base-color), color-mix(in srgb, var(--docs-warning-base-color) 75%, Canvas))",
            },
            "warning-background": {
                description: "Default warning background.",
                type: "color",
                value: "var(--docs-subtle-surface)",
            },
            "error-base-color": {
                description: "Base color for error feedback.",
                type: "color",
                value: "#e53935",
            },
            "error-color": {
                description: "Default error border color.",
                type: "color",
                mixName: "Error border",
                value: "light-dark(var(--docs-error-base-color), color-mix(in srgb, var(--docs-error-base-color) 90%, CanvasText))",
            },
            "error-text-color": {
                description: "Default error text color.",
                type: "color",
                mixName: "Error text",
                value: "light-dark(color-mix(in srgb, var(--docs-error-base-color) 80%, CanvasText), color-mix(in srgb, var(--docs-error-base-color) 75%, CanvasText))",
            },
            "error-background": {
                description: "Default error background.",
                type: "color",
                value: "var(--docs-subtle-surface)",
            },
            "success-base-color": {
                description: "Base color for success feedback.",
                type: "color",
                value: "#008d57",
            },
            "success-color": {
                description: "Default success border color.",
                type: "color",
                mixName: "Success border",
                value: "light-dark(var(--docs-success-base-color), color-mix(in srgb, var(--docs-success-base-color) 75%, CanvasText))",
            },

            "font-family": {
                description: "Default `font-family`.",
                type: "font",
                value: `"Inter Variable", sans-serif`,
                fallback: "sans-serif",
            },
            "line-height": {
                description: "Default `line-height`.",
                value: "1.5",
            },
            "font-line-height": {
                description:
                    "Deprecated alias for `--docs-line-height`. Set `--docs-line-height` to customize line height.",
                value: "var(--docs-line-height)",
            },
            "font-size": {
                description: "Default `font-size`.",
                type: "length",
                value: "16px",
            },
            "font-weight": {
                description: "Default `font-weight`.",
                value: "normal",
            },
        },
    },

    selection: {
        description: "Shared colors for selected items.",
        variables: {
            "background-color": {
                description: "Background color for selected items.",
                type: "color",
                value: "SelectedItem",
            },
            "text-color": {
                description: "Text color on the selected background.",
                type: "color",
                value: "SelectedItemText",
            },
        },
    },

    badge: {
        description: "Component badges",
        variables: {
            "component-color": {
                description: "Component badge text color",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "component-background": {
                description: "Component badge background color",
                type: "color",
                value: "var(--docs-tertiary-surface)",
            },
            "component-border": {
                description: "Component badge border color",
                type: "color",
                value: "var(--docs-tertiary-surface)",
            },
            "status-background": {
                description: "Status badge background color",
                type: "color",
                value: "var(--docs-secondary-surface)",
            },
        },
    },

    contextmenu: {
        description: "Style related to contextual menus",
        variables: {
            "background-color": {
                description: "Context menu background color",
                type: "color",
                value: "var(--docs-background-color)",
            },
            "border-color": {
                description: "Context menu border color",
                type: "color",
                value: "var(--docs-subtle-border)",
            },
            "highlight-color": {
                description: "Context menu highlight color",
                type: "color",
                value: "var(--docs-selection-background-color)",
            },
            "link-color-default": {
                description: "Context menu link default color",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "link-color-hover": {
                description: "Context menu link hover color",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "link-background-hover": {
                description: "Context menu link hover background color",
                type: "color",
                value: "var(--docs-navigation-hover-color)",
            },
        },
    },

    heading: {
        description: "Headings h1, h2, etc.",
        variables: {
            "font-family": {
                type: "font",
                value: `var(--docs-font-family)`,
            },
            "font-weight": { value: "var(--docs-font-weight)" },
            "font-weight-h1": {
                description: "Default `font-weight` for `h1` headings.",
                value: `var(--docs-font-weight)`,
            },
            "font-weight-h2": {
                description: "Default `font-weight` for `h2` headings.",
                value: `var(--docs-font-weight)`,
            },
            "font-weight-h3": {
                description: "Default `font-weight` for `h3` headings.",
                value: `var(--docs-font-weight)`,
            },
            "font-weight-h4": {
                description: "Default `font-weight` for `h4` headings.",
                value: `var(--docs-font-weight)`,
            },
            "font-weight-h5": {
                description: "Default `font-weight` for `h5` headings.",
                value: `var(--docs-font-weight)`,
            },
            "font-weight-h6": {
                description: "Default `font-weight` for `h6` headings.",
                value: `var(--docs-font-weight)`,
            },
            "letter-spacing-h1": {
                description: "Default `letter-spacing` for `h1` headings.",
                value: "-0.5px",
            },
            "letter-spacing-h2": {
                description: "Default `letter-spacing` for `h2` headings.",
                value: "-0.3px",
            },
            "letter-spacing-h3": {
                description: "Default `letter-spacing` for `h3` headings.",
                value: "-0.3px",
            },
            "letter-spacing-h4": {
                description: "Default `letter-spacing` for `h4` headings.",
                value: "-0.3px",
            },
            "line-height": { value: "1.4" },
            "margin-bottom-h1": {
                description: "Default `margin-bottom` for `h1` headings.",
                value: "1.5rem",
            },
            "margin-bottom-h2": {
                description: "Default `margin-bottom` for `h2` headings.",
                value: "1rem",
            },
            "margin-bottom-h3": {
                description: "Default `margin-bottom` for `h3` headings.",
                value: "1rem",
            },
            "margin-bottom-h4": {
                description: "Default `margin-bottom` for `h4` headings.",
                value: "0.5rem",
            },
            "margin-bottom-h5": {
                description: "Default `margin-bottom` for `h5` headings.",
                value: "0.5rem",
            },
            "margin-bottom-h6": {
                description: "Default `margin-bottom` for `h6` headings.",
                value: "0.5rem",
            },
        },
    },

    header: {
        description: "Style related to page header",
        variables: {
            "text-color-default": {
                description: "Default text color in the page header.",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "text-color-discrete": {
                description: "Secondary text color in the page header.",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "controls-font-size": {
                description:
                    "Font size for navigation and tools in the page header.",
                type: "length",
                value: "var(--docs-font-size)",
            },
            "background-color": {
                type: "color",
                value: "transparent",
                description: "Background color for page header.",
            },
            "border-color": {
                type: "color",
                value: "var(--docs-border-color)",
                description: "Border color for page header.",
            },
            "button-hover-background-color": {
                description:
                    "Default hover background for buttons in the page header.",
                type: "color",
                value: "var(--docs-secondary-surface)",
            },
            "brand-text-color": {
                description: "Color of the site name next to the logo.",
                type: "color",
                value: "var(--docs-header-text-color-default)",
            },
            "brand-font-size": {
                description: "Font size of the site name next to the logo.",
                value: "1.375rem",
            },
            "brand-font-weight": {
                description: "Font weight of the site name in the page header.",
                value: "600",
            },
        },
    },

    focus: {
        description: "Style for outline on focus",
        variables: {
            "box-shadow": {
                type: "shadow",
                value: "none",
                description:
                    "Optional focus shadow. Use `--docs-focus-outline` to customize the accompanying outline.",
            },
        },
    },

    footer: {
        description: "Style related to page footer",
        variables: {
            "text-color-default": {
                description: "Default text color in the page footer.",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "text-color-discrete": {
                description: "Secondary text color in the page footer.",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "text-color-link": {
                description: "Link color",
                type: "color",
                value: "var(--docs-text-color-link)",
            },
            "text-color-link-hover": {
                description: "Link color",
                type: "color",
                value: "CanvasText",
            },
            "background-color": {
                type: "color",
                value: "var(--docs-tertiary-surface)",
                description: "Background color for page footer.",
            },
            "border-color": {
                type: "color",
                value: "var(--docs-tertiary-surface)",
                description: "Border color for page footer.",
            },
        },
    },

    menu: {
        description: "Style related to the sidebar menu.",
        variables: {
            "background-color": {
                type: "color",
                value: "var(--docs-background-color)",
                description: "Background color for sidebar.",
            },
            "width-expanded": {
                description: "Width of sidebar in desktop resolution.",
                value: "230px",
            },
        },
    },

    "mobile-navigation": {
        description: "Colors for the open mobile navigation.",
        variables: {
            "background-color": {
                description: "Menu background color.",
                type: "color",
                value: "var(--docs-navigation-background-color, var(--docs-menu-background-color))",
            },
            "text-color": {
                description: "Menu text and icon color.",
                type: "color",
                value: "var(--docs-navigation-text-color)",
            },
            "selected-background-color": {
                description:
                    "Background color for the current page. Defaults to the top navigation highlight background, then the active navigation background.",
                type: "color",
                value: "initial",
            },
            "selected-text-color": {
                description: "Text color for the current page.",
                type: "color",
                value: "var(--docs-navigation-active-text-color)",
            },
            "selected-border-color": {
                description: "Border color for the current page.",
                type: "color",
                value: "var(--docs-mobile-navigation-selected-background-color)",
            },
        },
    },

    messagebox: {
        description: "Style related to markdown messageboxes.",
        variables: {
            "details-border": {
                description: "Border color for details variant",
                type: "color",
                value: "var(--docs-subtle-border)",
            },
            "details-background": {
                description: "Background color for details variant",
                type: "color",
                value: "var(--docs-secondary-surface)",
            },
            "info-border": {
                description: "Border color for info variant",
                type: "color",
                value: "var(--docs-info-color)",
            },
            "info-background": {
                description: "Background color for info variant",
                type: "color",
                value: "var(--docs-info-background)",
            },
            "warning-border": {
                description: "Border color for warning variant",
                type: "color",
                value: "var(--docs-warning-color)",
            },
            "warning-background": {
                description: "Background color for warning variant",
                type: "color",
                value: "var(--docs-warning-background)",
            },
            "danger-border": {
                description: "Border color for danger variant",
                type: "color",
                value: "var(--docs-error-color)",
            },
            "danger-background": {
                description: "Background color for danger variant",
                type: "color",
                value: "var(--docs-error-background)",
            },
        },
    },

    motd: {
        description: "MOTD processor",
        variables: {
            "text-color": {
                description: "Text color",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "info-accent-color": {
                description: "Accent color, info variant",
                type: "color",
                value: "var(--docs-info-color)",
            },
            "info-background-color": {
                description: "background color, info variant",
                type: "color",
                value: "var(--docs-info-background)",
            },
            "link-color": {
                description: "Link color",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "hover-color": {
                description: "Link color",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
        },
    },

    outline: {
        description: "Style related to outline",
        variables: {
            "heading-color": {
                description: "Header color",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "list-border-color": {
                description: "Outline border color in small device mode",
                type: "color",
                value: "var(--docs-subtle-border)",
            },
            "active-border-color": {
                description: "Border color for the current active item",
                type: "color",
                value: "var(--docs-navigation-highlight-color)",
            },
            "hover-background-color": {
                description: "Background color during hover",
                type: "color",
                value: "var(--docs-navigation-hover-color)",
            },
        },
    },

    tags: {
        description: "Style for documentation tags",
        variables: {
            "optional-background-color": {
                description: "Optional tag background color",
                type: "color",
                value: "transparent",
            },
            "optional-border-color": {
                description: "Optional tag border color",
                type: "color",
                value: "var(--docs-border-color)",
            },
            "optional-text-color": {
                description: "Optional tag text color",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "deprecated-background-color": {
                description: "Deprecated tag background color",
                type: "color",
                value: "var(--docs-error-background)",
            },
            "deprecated-border-color": {
                description: "Deprecated tag border color",
                type: "color",
                value: "var(--docs-error-color)",
            },
            "deprecated-text-color": {
                description: "Deprecated tag text color",
                type: "color",
                value: "var(--docs-error-text-color)",
            },
        },
    },

    topnav: {
        description: "Style related to topnav",
        variables: {
            "background-color": {
                description: "Background color",
                type: "color",
                value: "transparent",
            },
            "link-color-default": {
                description: "Link color",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "link-color-hover": {
                description: "Link hover color",
                type: "color",
                value: "CanvasText",
            },
            "link-color-highlight": {
                description: "Link highlight color",
                type: "color",
                value: "var(--docs-text-color-link-hover)",
            },
            "border-color-hover": {
                description: "Border hover color",
                type: "color",
                value: "var(--docs-navigation-hover-color)",
            },
            "border-color-highlight": {
                description: "Border highlight color",
                type: "color",
                value: "var(--docs-navigation-highlight-color)",
            },
        },
    },

    modal: {
        description: "Style for modal dialogs",
        variables: {
            "background-color": {
                description: "Background color for modal dialogs.",
                type: "color",
                value: "var(--docs-background-color)",
            },
            "text-color": {
                description: "Text color for modal dialogs.",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "border-color": {
                description: "Outer border color for modal dialogs.",
                type: "color",
                value: "var(--docs-border-color)",
            },
            "list-border-color": {
                description: "Border and separator color for modal lists.",
                type: "color",
                value: "var(--docs-border-color)",
            },
            "backdrop-color": {
                description: "Color of the overlay behind modal dialogs",
                type: "color",
                mixName: "Modal backdrop",
                value: "color-mix(in srgb, light-dark(CanvasText, Canvas) 75%, transparent)",
            },
        },
    },

    search: {
        description: "Style related to search processor",
        variables: {
            "text-color": {
                description: "Text color in the search dialog.",
                type: "color",
                value: "var(--docs-modal-text-color)",
            },
            "background-color": {
                description: "Background color for search dialog",
                type: "color",
                value: "var(--docs-modal-background-color)",
            },
            "border-color": {
                description: "Border color for search dialog",
                type: "color",
                value: "var(--docs-modal-border-color)",
            },
            "field-placeholder-color": {
                description: "Placeholder text color for the search input.",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "kbd-border-color": {
                description: "Border color for keyboard shortcut labels.",
                type: "color",
                value: "var(--docs-border-color)",
            },
            "button-color-hover": {
                description: "Button hover in top navigation",
                type: "color",
                value: "var(--docs-header-button-hover-background-color)",
            },
        },
    },

    version: {
        description: "Version processor",
        variables: {
            "text-color": {
                description: "Text color for version dialog",
                type: "color",
                value: "var(--docs-modal-text-color)",
            },
            "link-color": {
                description: "Link color",
                type: "color",
                value: "var(--docs-text-color-discrete)",
            },
            "hover-color": {
                description: "Link color",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "background-color": {
                description: "Background color for version dialog",
                type: "color",
                value: "var(--docs-modal-background-color)",
            },
            "border-color": {
                description: "Border color for version dialog",
                type: "color",
                value: "var(--docs-modal-border-color)",
            },
        },
    },

    cookie: {
        description: "Cookie processor",
        variables: {
            "background-color": {
                description: "Background color",
                type: "color",
                value: "var(--docs-secondary-surface)",
            },
            "border-color": {
                description: "Border color",
                type: "color",
                value: "var(--docs-subtle-border)",
            },
            "button-background-color": {
                description:
                    "Optional background color for both cookie button variants.",
                type: "color",
                value: "initial",
            },
            "button-text-color": {
                description:
                    "Optional text color for both cookie button variants.",
                type: "color",
                value: "initial",
            },
            "button-border-color": {
                description:
                    "Optional border color for both cookie button variants.",
                type: "color",
                value: "initial",
            },
            "button-hover-background-color": {
                description:
                    "Optional background for hovered and pressed cookie buttons. Defaults to a mix of the button background and text.",
                type: "color",
                value: "initial",
            },
        },
    },

    code: {
        description: "Code mark-up",
        variables: {
            "font-family": {
                description:
                    "Font family for inline code and source code blocks.",
                value: '"JetBrains Mono Variable", Consolas, "Liberation Mono", Courier, monospace',
                fallback: 'Consolas, "Liberation Mono", Courier, monospace',
            },
            "font-size": {
                description:
                    "Font size for inline code and source code blocks.",
                type: "length",
                value: "0.875rem",
            },
            "background-color": {
                description:
                    "Background for inline code and the area around code examples.",
                type: "color",
                value: "light-dark(var(--docs-secondary-surface), var(--docs-tertiary-surface))",
            },
            "block-background-color": {
                description: "Background for source code blocks.",
                type: "color",
                value: "light-dark(var(--docs-subtle-surface), var(--docs-secondary-surface))",
            },
            "border-color": {
                description: "Default code border.",
                type: "color",
                value: "color-mix(in srgb, var(--docs-code-block-background-color) 92%, CanvasText)",
            },
            "optional-background-color": {
                description: "darker code background.",
                type: "color",
                value: "color-mix(in srgb, var(--docs-code-background-color) 96%, CanvasText)",
            },
        },
    },

    navigation: {
        description: "Style related to sidebar navigation.",
        variables: {
            "background-color": {
                description:
                    "Background color for sidebar navigation. When unset, the sidebar uses `--docs-menu-background-color`.",
                type: "color",
                value: "initial",
            },
            "text-color": {
                description:
                    "Sidebar text and icon color. Defaults to the local `--docs-text-color-default`.",
                type: "color",
                value: "initial",
            },
            "active-background": {
                description: "Link active background color",
                type: "color",
                value: "var(--docs-selection-background-color)",
            },
            "active-text-color": {
                description: "Text color for the current page.",
                type: "color",
                value: "var(--docs-selection-text-color)",
            },
            "active-hover-background": {
                description:
                    "Link background when hovering over the current page.",
                type: "color",
                value: "transparent",
            },
            "highlight-color": {
                description:
                    "Shared highlight color for selected navigation items.",
                type: "color",
                value: "var(--docs-navigation-active-background)",
            },
            "hover-color": {
                description:
                    "Shared hover color for navigation backgrounds and borders.",
                type: "color",
                value: "var(--docs-tertiary-surface)",
            },
        },
    },

    tab: {
        description: "Style related to tabs",
        variables: {
            "list-border-color": {
                description: "Border beneath the tab list.",
                type: "color",
                value: "var(--docs-subtle-border)",
            },
            "hover-border-color": {
                description:
                    "Bottom border on tab hover and background of the More button when hovered or pressed.",
                type: "color",
                value: "var(--docs-navigation-hover-color)",
            },
            "active-border-color": {
                description: "Border beneath the selected tab.",
                type: "color",
                value: "var(--docs-navigation-highlight-color)",
            },
            "hover-border": {
                description: "Tab hover color",
                documented: false,
                type: "color",
                value: "var(--docs-tab-hover-border-color)",
            },
            "border-color": {
                description: "Tab active color",
                documented: false,
                type: "color",
                value: "var(--docs-tab-active-border-color)",
            },
        },
    },

    table: {
        description: "Style for documentation tables.",
        variables: {
            "code-text-color": {
                description:
                    "Text color for inline code in documentation tables.",
                type: "color",
                value: highlightTextColor,
            },
        },
    },
};
