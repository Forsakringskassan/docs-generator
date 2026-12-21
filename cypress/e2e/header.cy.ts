describe("Header", () => {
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

    it("keeps the navigation below the brand on wide screens", () => {
        cy.viewport(1920, 720);
        cy.visit("/");
        cy.get(".docs-page-header").should(($header) => {
            const brand = $header
                .find(".docs-page-header__left")[0]
                .getBoundingClientRect();
            const nav = $header.find("#docs-topnav")[0].getBoundingClientRect();
            expect(nav.top).to.be.at.least(brand.bottom);
            expect(nav.left).to.equal(brand.left);
            expect($header.outerWidth()).to.equal(1600);
        });
    });

    it("hides the search shortcut before switching to the mobile menu", () => {
        cy.viewport(1010, 720);
        cy.visit("/");
        cy.get("#docs-topnav").should("be.visible");
        cy.get("#docs-search kbd").should("not.be.visible");

        cy.viewport(320, 720);
        cy.get(".docs-mobile-nav-label").should("be.visible");
        cy.get("#docs-search button").should("be.visible");
        cy.get(".docs-page-header__brand .version").should("be.visible");

        cy.viewport(1440, 720);
        cy.get("#docs-topnav").should("be.visible");
        cy.get("#docs-search kbd").should("be.visible");
    });

    it("keeps a short menu visible on narrow screens", () => {
        cy.viewport(320, 720);
        cy.visit("/integration-tests/minimal/");
        cy.get("#docs-topnav").should("be.visible");
        cy.get(".docs-mobile-nav").should("not.be.visible");
        cy.get("#docs-topnav a").first().click();
        cy.get(".sidenav__toggle-label").click();
        cy.get("#docs-sidenav nav").should("be.visible");
        cy.document().should(({ documentElement }) => {
            expect(documentElement.scrollWidth).to.equal(
                documentElement.clientWidth,
            );
        });
    });

    it("opens and closes the mobile menu", () => {
        cy.viewport(320, 720);
        cy.visit("/integration-tests/navigation/");
        cy.get("#docs-topnav").should("not.be.visible");
        cy.get(".docs-mobile-nav-label").click();
        cy.get("#nav-container").should("be.visible");
        cy.get(".docs-mobile-nav__close").click();
        cy.get("#nav-container").should("not.be.visible");
    });
});
