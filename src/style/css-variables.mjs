const primaryTextColor = "CanvasText";
const primarySurfaceColor = "Canvas";
const subtleSurfaceColor = "color-mix(in srgb, Canvas 98%, CanvasText)";
const secondarySurfaceColor = "color-mix(in srgb, Canvas 96%, CanvasText)";
const tertiarySurfaceColor = "color-mix(in srgb, Canvas 92%, CanvasText)";
const selectionBackgroundColor = "SelectedItem";

const secondaryTextColor = "color-mix(in srgb, CanvasText 64%, Canvas)";

const subtleBorderColor = `color-mix(in srgb, ${secondarySurfaceColor} 92%, CanvasText)`;
const borderColor = "color-mix(in srgb, Canvas 84%, CanvasText)";
const warningBaseColor = "#ffbe10";
const warningBorderColor = `light-dark(${warningBaseColor}, color-mix(in srgb, ${warningBaseColor} 75%, Canvas))`;
const dangerBorderBaseColor = "#e53935";
const dangerBorderColor = `light-dark(${dangerBorderBaseColor}, color-mix(in srgb, ${dangerBorderBaseColor} 90%, CanvasText))`;
const dangerTextColor = `light-dark(color-mix(in srgb, ${dangerBorderBaseColor} 80%, CanvasText), color-mix(in srgb, ${dangerBorderBaseColor} 75%, CanvasText))`;
const successBaseColor = "#008d57";
const successColor = `light-dark(${successBaseColor}, color-mix(in srgb, ${successBaseColor} 75%, CanvasText))`;

export const colorMixNames = new Map([
    [subtleSurfaceColor, "Subtle surface"],
    [secondarySurfaceColor, "Secondary surface"],
    [tertiarySurfaceColor, "Tertiary surface"],
    [secondaryTextColor, "Secondary text"],
    [subtleBorderColor, "Subtle border"],
    [borderColor, "Standard border"],
    [warningBorderColor, "Warning border"],
    [dangerBorderColor, "Error border"],
    [dangerTextColor, "Error text"],
    [successColor, "Success border"],
]);

export const coreColorMixes = {
    "tertiary-surface": tertiarySurfaceColor,
};

export default {
    "*": {
        description: "Global styling, e.g. default values.",
        variables: {
            "background-color": {
                description: "Default background color",
                type: "color",
                value: primarySurfaceColor,
            },
            "font-family": {
                description: "Default `font-family`.",
                type: "font",
                value: `"Inter Variable", sans-serif`,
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
            "text-color-default": {
                description: "Default text color for regular text.",
                type: "color",
                value: primaryTextColor,
            },
            "text-color-discrete": {
                description: "Default color for secondary text.",
                type: "color",
                value: secondaryTextColor,
            },
            "text-color-link": {
                description: "Link text color.",
                type: "color",
                value: "LinkText",
            },
            "text-color-link-hover": {
                description: "Link text color.",
                type: "color",
                value: "var(--docs-text-color-default)",
            },
            "info-color": {
                description: "Default info color.",
                type: "color",
                value: "AccentColor",
            },
            "info-background": {
                description: "Default info background.",
                type: "color",
                value: subtleSurfaceColor,
            },
            "warning-color": {
                description: "Default warning color.",
                type: "color",
                value: warningBorderColor,
            },
            "warning-background": {
                description: "Default warning background.",
                type: "color",
                value: subtleSurfaceColor,
            },
            "error-color": {
                description: "Default error border color.",
                type: "color",
                value: dangerBorderColor,
            },
            "error-text-color": {
                description: "Default error text color.",
                type: "color",
                value: dangerTextColor,
            },
            "error-background": {
                description: "Default error background.",
                type: "color",
                value: subtleSurfaceColor,
            },
            "success-color": {
                description: "Default success color.",
                type: "color",
                value: successColor,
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
                value: tertiarySurfaceColor,
            },
            "component-border": {
                description: "Component badge border color",
                type: "color",
                value: tertiarySurfaceColor,
            },
            "status-background": {
                description: "Status badge background color",
                type: "color",
                value: secondarySurfaceColor,
            },
        },
    },

    contextmenu: {
        description: "Style related to contextual menus",
        variables: {
            "background-color": {
                description: "Context menu background color",
                type: "color",
                value: "#ffffff",
            },
            "border-color": {
                description: "Context menu border color",
                type: "color",
                value: "#ddddde",
            },
            "highlight-color": {
                description: "Context menu highlight color",
                type: "color",
                value: "#e7f0e9",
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
                value: "#ddddde",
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
                value: "#1b1e23",
            },
            "text-color-discrete": {
                description: "Secondary text color in the page header.",
                type: "color",
                value: "#5f6165",
            },
            "background-color": {
                type: "color",
                value: "transparent",
                description: "Background color for page header.",
            },
            "border-color": {
                type: "color",
                value: "#ddddde",
                description: "Border color for page header.",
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
                value: tertiarySurfaceColor,
                description: "Background color for page footer.",
            },
            "border-color": {
                type: "color",
                value: tertiarySurfaceColor,
                description: "Border color for page footer.",
            },
        },
    },

    menu: {
        description: "Style related to the sidebar menu.",
        variables: {
            "background-color": {
                type: "color",
                value: "transparent",
                description: "Background color for sidebar.",
            },
            "width-expanded": {
                description: "Width of sidebar in desktop resolution.",
                value: "230px",
            },
        },
    },

    messagebox: {
        description: "Style related to markdown messageboxes.",
        variables: {
            "details-border": {
                description: "Border color for details variant",
                type: "color",
                value: subtleBorderColor,
            },
            "details-background": {
                description: "Background color for details variant",
                type: "color",
                value: secondarySurfaceColor,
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
            "heading-heading-color": {
                description: "Header color",
                type: "color",
                value: "#5f6165",
            },
            "list-border-color": {
                description: "Outline border color in small device mode",
                type: "color",
                value: "#ddddde",
            },
            "active-border-color": {
                description: "Border color for the current active item",
                type: "color",
                value: "#116a3e",
            },
            "hover-background-color": {
                description: "Background color during hover",
                type: "color",
                value: "#ddddde",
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
                value: borderColor,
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
                value: "var(--docs-text-color-link-hover)",
            },
            "link-color-highlight": {
                description: "Link highlight color",
                type: "color",
                value: "var(--docs-text-color-link-hover)",
            },
            "border-color-hover": {
                description: "Border hover color",
                type: "color",
                value: "#afcfb5",
            },
            "border-color-highlight": {
                description: "Border highlight color",
                type: "color",
                value: "#116a3e",
            },
        },
    },

    selection: {
        description: "Shared colors for selected items.",
        variables: {
            "background-color": {
                description: "Background color for selected items.",
                type: "color",
                value: selectionBackgroundColor,
            },
            "text-color": {
                description: "Text color on the selected background.",
                type: "color",
                value: "SelectedItemText",
            },
        },
    },

    search: {
        description: "Style related to search processor",
        variables: {
            "text-color": {
                description: "Text color in the search dialog.",
                type: "color",
                value: "inherit",
            },
            "background-color": {
                description: "Background color for search dialog",
                type: "color",
                value: "var(--docs-background-color)",
            },
            "border-color": {
                description: "Border color for search dialog",
                type: "color",
                value: "#000",
            },
            "button-color-hover": {
                description: "Button hover in top navigation",
                type: "color",
                value: "#f4f4f4",
            },
        },
    },

    version: {
        description: "Version processor",
        variables: {
            "text-color": {
                description:
                    "Unused by the version dialog, which uses `--docs-text-color-default`.",
                type: "color",
                value: "var(--docs-text-color-discrete)",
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
                value: "var(--docs-background-color)",
            },
            "border-color": {
                description: "Border color for version dialog",
                type: "color",
                value: "#000",
            },
        },
    },

    cookie: {
        description: "Cookie processor",
        variables: {
            "background-color": {
                description: "Background color",
                type: "color",
                value: "#f5f6fa",
            },
            "border-color": {
                description: "Border color",
                type: "color",
                value: "#4a52b6",
            },
        },
    },

    code: {
        description: "Code mark-up",
        variables: {
            "background-color": {
                description: "Default code background.",
                type: "color",
                value: "#f4f4f4",
            },
            "border-color": {
                description: "Default code border.",
                type: "color",
                value: "#ddddde",
            },
            "optional-background-color": {
                description: "darker code background.",
                type: "color",
                value: "#e5e5e5",
            },
        },
    },

    navigation: {
        description: "Style related to navigation",
        variables: {
            "active-background": {
                description: "Link active background color",
                type: "color",
                value: "#ddd",
            },
            "highlight-color": {
                description: "Link highlight color",
                type: "color",
                value: "#116a3e",
            },
            "hover-color": {
                description: "Link hover color",
                type: "color",
                value: "#ddd",
            },
        },
    },

    tab: {
        description: "Style related to tabs",
        variables: {
            "hover-border": {
                description: "Tab hover color",
                type: "color",
                value: "var(--docs-tab-hover-border-color)",
            },
            "border-color": {
                description: "Tab active color",
                type: "color",
                value: "var(--docs-tab-active-border-color)",
            },
        },
    },

    table: {
        description: "Style for documentation tables.",
        variables: {
            "stripe-background-color": {
                description:
                    "Background color for alternating documentation table rows.",
                type: "color",
                value: secondarySurfaceColor,
            },
        },
    },
};
