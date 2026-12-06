/* eslint-disable-next-line unicorn/no-unnecessary-parameters -- technical debt  */
function setViewPort(width: number, height: number): void {
    cy.viewport(width, height);
    cy.visit("/integration-tests/navigation/");
}

function getHeaderRects(): Cypress.Chainable<{
    leftRect: DOMRect;
    rightRect: DOMRect;
}> {
    return cy.get(".docs-page-header__left").then(($left) => {
        return cy.get(".docs-page-header__right").then(($right) => {
            return cy.wrap({
                leftRect: $left[0].getBoundingClientRect(),
                rightRect: $right[0].getBoundingClientRect(),
            });
        });
    });
}

describe("Full screen", () => {
    it("shows the desktop menu and cookie choices before Search is ready", () => {
        cy.viewport(1725, 720);
        cy.visit("/integration-tests/navigation/");
        const scripts = Promise.withResolvers<null>();
        cy.intercept("**/assets/runtime-*.js", () => scripts.promise);
        cy.intercept(
            "**/assets/processors_search_search-*.js",
            () => scripts.promise,
        );

        // cy.visit waits for load. A frame lets us inspect the page before that event.
        cy.document().then((doc) => {
            const frame = doc.createElement("iframe");
            frame.width = "1440";
            frame.height = "600";
            frame.title = "Documentation";
            frame.src = "/";
            doc.body.append(frame);
            cy.wrap(frame)
                .its("0.contentDocument.body")
                .should("not.be.empty")
                .as("pageBody");
        });
        cy.get("@pageBody").find("#docs-topnav").should("be.visible");
        cy.get("@pageBody").find("#docs-search button").should("be.disabled");
        cy.get("@pageBody").find(".cookie-warning").should("be.visible");
        cy.get("@pageBody").find("#consent-functional-button").click();
        cy.get("@pageBody").find(".cookie-warning").should("not.be.visible");
        cy.then(() => scripts.resolve(null));
        cy.get("@pageBody")
            .find("#docs-search button")
            .should("be.enabled")
            .click();
        cy.get("@pageBody").find("#search-dialog").should("be.visible");
    });

    it("Ensures the left and right columns stay on the same row (no wrap)", () => {
        cy.setCookie("doc-hide-cookie-warning", "");
        setViewPort(1725, 720);

        getHeaderRects().then(({ leftRect, rightRect }) => {
            expect(rightRect.top).to.be.lessThan(leftRect.bottom);

            expect(leftRect.top).to.be.lessThan(rightRect.bottom);
        });

        //hen on a single row, 'is-single-row' forces the top menu to the right side, aligning it next to the search function.
        cy.get(".docs-page-header")
            .should("have.class", "is-single-row")
            .and("not.have.class", "is-multi-row");
    });
});

describe("tablet size", () => {
    it("Confirms that the header wraps into two rows at 1024x720", () => {
        //At 1024px, the top menu exceeds one row and requires flex-wrap to break into two rows.
        setViewPort(1024, 720);

        getHeaderRects().then(({ leftRect, rightRect }) => {
            //Subtract -2 for safety margin to prevent test failure from minor browser rounding errors.
            expect(rightRect.top).to.be.greaterThan(leftRect.bottom - 2);
        });

        //If the top menu wraps, the 'is-multi-row' class triggers and shifts the top menu alignment to the left.
        cy.get(".docs-page-header")
            .should("have.class", "is-multi-row")
            .and("not.have.class", "is-single-row");
    });
});

describe("mobile size", () => {
    it("Mobile view - verify menu toggle and layout", () => {
        //Viewports below 640px (e.g., 639px) fall under the small breakpoint and adopt the mobile header appearance.
        setViewPort(639, 720);
        cy.get(".docs-page-header__right .docs-topnav").should(
            "not.be.visible",
        );

        cy.get(".docs-page-header__right .docs-mobile-nav").should(
            "be.visible",
        );

        cy.get(".docs-mobile-nav-label").click();
        cy.get("#nav-container").should("be.visible");
        cy.get(".docs-mobile-nav__close").click();
        cy.get("#nav-container").should("not.be.visible");

        getHeaderRects().then(({ leftRect, rightRect }) => {
            //Subtract -2 for safety margin to prevent test failure from minor browser rounding errors.
            expect(rightRect.top).to.be.greaterThan(leftRect.bottom - 2);
        });
    });
});
