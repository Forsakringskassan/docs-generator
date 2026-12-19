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
    beforeEach(() => {
        cy.setCookie("doc-hide-cookie-warning", "");
    });

    it("shows desktop navigation without the main and search scripts", () => {
        cy.viewport(1440, 720);
        const emptyScript = {
            body: "",
            headers: { "content-type": "application/javascript" },
        };
        cy.intercept("**/assets/runtime-*.js", emptyScript).as("runtime");
        cy.intercept("**/assets/processors_search_search-*.js", emptyScript).as(
            "search",
        );
        cy.visit("/");
        cy.wait(["@runtime", "@search"]);
        cy.get("#docs-topnav a.docs-topnav__anchor")
            .first()
            .should("be.visible");
        cy.get("#docs-search button").should("be.disabled");
    });

    it("Ensures the left and right columns stay on the same row (no wrap)", () => {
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
