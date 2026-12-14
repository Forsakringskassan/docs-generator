it("should load images referenced in Markdown", () => {
    cy.visit("/markdown/images.html");
    cy.get('#docs-content img[alt="Photo of a cat"]')
        .should("have.prop", "naturalWidth")
        .and("be.gt", 0);
});
