describe("is-mobile menu and sidemeny", () => {
    beforeEach(() => {
        cy.setCookie("doc-hide-cookie-warning", "");
    });

    it("switches between mobile and desktop navigation when resized", () => {
        // The extra toolbar widget leaves too little room for the menu at 1100px.
        // Keep the viewport short so the header affects the document height.
        cy.viewport(1100, 360);
        cy.visit("/integration-tests/navigation/foo/foo-1.html");
        cy.get(".docs-mobile-nav").should("be.visible");

        cy.viewport(1725, 360);
        cy.get("#docs-topnav").should("be.visible");

        cy.viewport(1100, 360);
        cy.get(".docs-mobile-nav").should("be.visible");
    });

    it("should show side menu width > 1024", () => {
        cy.viewport(1100, 720);
        cy.visit("/integration-tests/navigation/foo/foo-1.html");
        cy.get("#docs-topnav").should("not.be.visible");
        cy.get(".docs-mobile-nav").should("be.visible");
        cy.get("#docs-sidenav").should("be.visible");
    });

    it("should not show side menu < 1024", () => {
        cy.viewport(1000, 720);
        cy.visit("/integration-tests/navigation/foo/foo-1.html");
        cy.get("#docs-topnav").should("not.be.visible");
        cy.get(".docs-mobile-nav").should("be.visible");
        cy.get("#docs-sidenav").should("not.be.visible");
    });
});
