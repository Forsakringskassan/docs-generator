# Integration test: extract markdown

This integration test contains a project using the `extractMarkdownProcessor()` to bundle documentation to a package.

- The build should succeed.
- Unit tests should succeed.
- Examples and all their (transitive) dependencies should be copied, including type-only imports, re-exports and imported Vue components (one case per folder in `src`, see `docs/with-dependencies.md`).
