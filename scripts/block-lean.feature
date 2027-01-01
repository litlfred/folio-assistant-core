Feature: block-lean facts and documentation links for the ∀ pane

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::a_lean.ref_names_its_declaration,_package_prefix_or_not
  Scenario: a lean.ref names its declaration, with or without a package prefix
    When lean.ref values with and without package prefixes are parsed
    Then the declaration name is extracted and invalid refs yield undefined

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::an_upstream_Mathlib_declaration_links_Mathlib's_docs_(owner,_2026-12-04)
  Scenario: an upstream Mathlib declaration builds a Mathlib docs search URL
    When mathlibDocsUrl is called for ENNReal and Nat.Prime.two_le
    Then it returns the leanprover-community mathlib4_docs find URL for each declaration

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::blockLean_marks_an_upstream_external_Mathlib_block_compiled_and_falls_back_to_Mathlib_docs
  Scenario: blockLean treats an external mathlib declaration as compiled and links Mathlib docs when no local docs index resolves it
    When blockLean inspects a mathlib:Nat.Prime.two_le block with validation external
    Then status is compiled and docs falls back to mathlib4_docs unless a local docs index provides a link

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::the_KG_viewer_is_opened_at_the_declaration,_in_its_module
  Scenario: the KG viewer opens at the declaration inside its module
    When docsFromIndex resolves declarations against a KG index
    Then present declarations map to lean/#/m/<module>/<decl> and missing ones are omitted

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::a_thin-page_render_links_a_paged_declaration's_page_and_node,_else_its_module_page's_anchor_(owner,_2026-11-28)
  Scenario: a thin-page render links a paged declaration's page and node, else its module anchor
    When docsFromIndex and nodeFromIndex inspect a thin-page KG index
    Then safe stems link to their declaration page and JSON-LD node while unsafe or unpaged ones fall back to the module anchor

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::doc-gen4's_static_HTML_is_the_fallback,_and_a_link_out_of_the_render_is_refused
  Scenario: doc-gen4 static HTML is used as fallback while escaping links are refused
    When docsFromIndex reads a static doc-gen4 index with valid and escaping links
    Then only relative links inside the render are returned

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::a_site-root_link_is_made_relative_to_the_page,_keeping_its_fragment
  Scenario: a site-root link is made relative to the current page while keeping its fragment
    When linkFromPage rebases a site-root Lean URL from en/qou
    Then the relative prefix is prepended and the fragment is preserved

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::the_mounted_render_is_read_first,_and_its_KG_form_before_its_static_one
  Scenario: a mounted Lean render prefers its KG index over its static doc-gen4 index
    When a mount directory acquires first a static index and then a KG index
    Then readDocsIndex returns static first and kg once data/index.json and data/names.json exist

  @test:scripts/block-lean.test.ts::block-lean:_the_∀_icon's_facts_(owner,_2026-11-19)::a_project_site's_address_is_derived_from_owner/repo,_never_written
  Scenario: a GitHub Pages URL is derived from owner/repo
    When pagesUrlOf parses valid and invalid repository slugs
    Then valid slugs yield https://<owner>.github.io/<repo> and invalid ones yield undefined

  @test:scripts/block-lean.test.ts::block-lean:_one_sub-KG_per_package_(owner,_2026-11-24)::a_visualiser_ref_is_read_as_a_site_path,_as_landingLinks_reads_it,_and_the__site/_form_still_works
  Scenario: visualiserRoute accepts site-relative and _site/ refs and rejects unsafe paths
    When visualiserRoute parses relative, _site/, absolute, external and traversal refs
    Then clean relative routes are normalised and unsafe paths yield undefined

  @test:scripts/block-lean.test.ts::block-lean:_one_sub-KG_per_package_(owner,_2026-11-24)::a_block_links_into_the_lean_directory_belonging_to_its_own_paper;_else_the_first_declared
  Scenario: a block links into its own paper's Lean directory or falls back to the first declared
    When leanDocs resolves multiple declared Lean directories
    Then each paper resolves its own route and an unmatched paper falls back to the first declared

  @test:scripts/block-lean.test.ts::block-lean:_one_sub-KG_per_package_(owner,_2026-11-24)::a_declaration_of_another_package_links_into_that_package's_render_(owner,_2026-11-28)
  Scenario: a declaration from another package links into that package's render
    When leanLinks builds a lookup across two paper Lean renders
    Then declarations from either package resolve to their owning render
