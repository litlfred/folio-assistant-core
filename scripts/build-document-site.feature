Feature: building a document folio's site

  @test:scripts/build-document-site.test.ts::build-document-site::scaffoldedFolioBuilds
  Scenario: a freshly scaffolded document folio builds: index, one page per document, block anchors intact
    Given a freshly scaffolded document folio
    When the site is built
    Then there are no errors and one document, handbook, titled Handbook
    And the index and the handbook page exist, with the block and chapter anchors
    And the landing links the handbook and the review page, with no block counts

  @test:scripts/build-document-site.test.ts::build-document-site::statusInTitle
  Scenario: a document's status is part of its title: heading, page title and landing list
    Given the handbook's meta status is "Working Draft"
    When the site is built
    Then the title, heading and page title read "Handbook - Working Draft"

  @test:scripts/build-document-site.test.ts::build-document-site::downloadLinks
  Scenario: with --downloads, the current Word and PDF are linked under the title and on the landing
    Given a freshly scaffolded document folio
    When the site is built with downloads on
    Then the handbook page has a download line just after its title
    And it links export/handbook-public-comment-latest.docx and .pdf, and the export page
    And the landing links the same two files beside the document

  @test:scripts/build-document-site.test.ts::build-document-site::noDownloadLinksByDefault
  Scenario: without --downloads, no page links an export that may not have been built
    When the site is built
    Then neither the handbook page nor the landing links a download

  @test:scripts/build-document-site.test.ts::build-document-site::downloadLinksFromAnyPage
  Scenario: the download links are relative to the page they are on
    Then from the structured-assets page they climb one directory to export/
    And with no title on the page, the line goes first

  @test:scripts/build-document-site.test.ts::build-document-site::kgNodesPublished
  Scenario: every block's KG node is published, one per block and as the document's graph
    When the site is built
    Then the block's KG node is published on its own and in the document's graph

  @test:scripts/build-document-site.test.ts::build-document-site::everyMintedNodeIriIsServed
  Scenario: every IRI a published copy of a block node mints is served by the site
    Given a folio that declares the iriBase its block nodes are minted under
    When the site is built
    Then the document's graph names each node by its absolute IRI
    And check:site-iris finds every IRI the kg copies, the graph and the node pages mint served

  @test:scripts/build-document-site.test.ts::build-document-site::editRuntimeAndValues
  Scenario: a one-page document carries the edit-links runtime (✍ suggest) and the site its values.jsonld
    When the site is built with a repository for actions
    Then the page carries the edit configuration, the values link and the suggest runtime
    And values.jsonld is an empty graph

  @test:scripts/build-document-site.test.ts::build-document-site::editorCheckerBundled
  Scenario: an editor-checker profile for the content type is bundled, and the page config names it and the graph
    Given a profile with an editor checker for documents
    When the site is built
    Then the checker module is bundled
    And the page config names the graph and the checker profile

  @test:scripts/build-document-site.test.ts::build-document-site::missingOrStaleKgNodeFails
  Scenario: a block with no KG node, or a stale one, fails the build: the graph is never silently absent
    When the site is built without a block's KG node, and with a stale one
    Then each build fails naming the node and the generator to run

  @test:scripts/build-document-site.test.ts::build-document-site::pagesUnderLocale
  Scenario: pages are under the locale, data is not, and the landing stays at the root (#2527)
    When the site is built lazily
    Then the pages are under en/ and none at the old paths
    And the block data and outline.json are at the root and the outline names the en/ page
    And the shell fetches its blocks from the root

  @test:scripts/build-document-site.test.ts::build-document-site::markdownTableRenders
  Scenario: a Markdown table in a block renders as a <table>, not raw pipes (fz39)
    Given a block with a Markdown table
    When the site is built
    Then the page has a table with the cell and no raw pipes

  @test:scripts/build-document-site.test.ts::build-document-site::outlineInManifestOrder
  Scenario: outline.json lists sections in manifest order, keyed exactly as the ChangeSet keys them (eb4l)
    When the site is built
    Then outline.json is a folio-outline/v1 listing prose:overview
    And its section keys are the ChangeSet's

  @test:scripts/build-document-site.test.ts::build-document-site::noDocumentIsError
  Scenario: a folio with no document is an error, not an empty site
    Given a folio with no document
    When the site is built
    Then the first error says there is no document manifest
    And no index is written

  @test:scripts/build-document-site.test.ts::the_harness_rail_lands_in_the_page,_not_in_its_stylesheet_(owner,_2026-10-05)::bodyAndMainAfterStyle
  Scenario: every page's first <body and <main are the real tags, after the style
    When the site is built
    Then on every page the first body and main tags come after the style

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::mathClaimedBeforeEmphasis
  Scenario: with math on, an equation is claimed before emphasis and marked for KaTeX
    When prose with inline and display math is rendered with math on
    Then the inline math is marked for KaTeX and display math is present
    And no emphasis is made from the asterisk

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::mathOffDollarsStayProse
  Scenario: with math off, a document's dollar amounts stay prose
    When "It cost $5 million and $3 more." is rendered with math off
    Then no math is made and the text is kept

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::deftermAndRefterm
  Scenario: :defterm becomes a definition with an id, :refterm links to it
    When prose with :defterm and :refterm is rendered
    Then the defterm is a dfn with an id and the refterm links to it

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::otherDirectiveKeptAsText
  Scenario: a directive of any other name is put back as the text it was written as
    When "Ratio note:alpha stays." is rendered
    Then the text is kept as written

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::citeOutsideFences
  Scenario: \cite becomes a citation label, but not inside fenced code
    When prose with a \cite and a fenced \cite is converted
    Then the first becomes a citation label and the fenced one is kept

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::citedKeysLinkBibliography
  Scenario: given a bibliography, each cited key links to its entry there (bean 63q4)
    When a \cite with a locator is converted with a bibliography URL
    Then each key links its entry and the locator follows

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::citationsUnlinkedWithoutBibliography
  Scenario: without a bibliography, citations stay unlinked labels
    When \cite{x} is converted without a bibliography
    Then it is an unlinked label [x]

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::renderPassesBibliography
  Scenario: renderDocumentHtml passes the bibliography through
    When prose with a \cite is rendered with a bibliography URL
    Then the key links to /bib/#ref-x

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::macroTableFromManifest
  Scenario: the macro table is the viewer's: \name -> tex from the paper manifest
    When the KaTeX macro table is made
    Then the paper manifest's macro is included and the viewer's default \bigbowtie is \bowtie

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::contentBlockTitlesBolded
  Scenario: content-block titles render bold alongside the kind label on standalone and themed paper pages (owner, 2026-12-16)
    When the paper stylesheet is emitted for standalone and themed document pages
    Then block titles after .fa-block-kind and linked .fa-block-title anchors carry font-weight 700 at 1.06em

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::splitBlocksKeepsShell
  Scenario: splitBlocks keeps headings and anchors in the shell, never splits inside a fence
    When a page with headings, anchors and a fence is split into blocks
    Then the blocks are prose:a and prose:b, the fence staying inside the first
    And the shell keeps the headings and anchors and a placeholder per block, without block text

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::splitBlocksMovesFrameOpener
  Scenario: splitBlocks moves a figure or table frame's opener into its block, so the shell stays balanced
    When a page with a numbered table frame is split
    Then the frame's opener and closer move into the table's block
    And every block's div tags balance

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::lazyAlwaysShellChunksHydrated
  Scenario: --lazy always: a shell, chunked block JSON, and the whole text in index.hydrated.html
    When the site is built lazily with actions
    Then the shell has anchors and placeholders but not the block text
    And the chunk and the hydrated page carry the text, edit link and coded feedback
    And the outline records the hydrated page, one chunk and the block's chunk

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::autoStaysOnePage
  Scenario: auto stays one page below the threshold
    When the small site is built with defaults
    Then there is no hydrated page and no block data

  @test:scripts/build-document-site.test.ts::pageContents_—_the_document's_index_for_the_harness_rail::pageContentsChaptersRows
  Scenario: chapters are rows, their sections the rows' children, each pointing at the label anchor before its heading
    When the contents of a page with chapters and sections are made
    Then chapters with an anchor are rows and their sections children, each pointing at its anchor
    And a page with no section anchors gives nothing

  @test:scripts/build-document-site.test.ts::preambleMacros::reads_paper_LaTeX_preamble_macros_and_lets_manifest_macros_override
  Scenario: paper LaTeX preamble macros (\pp, \yng, \DeclareMathOperator) are read for KaTeX while manifest macros win on conflict
    When a paper directory holds latex/macros.tex defining \pp, \yng, \Tr and an overridden macro
    Then preambleMacros extracts \pp, \yng and \Tr, skips comments and optional-default macros, and manifest macros win on conflict

  @test:scripts/build-document-site.test.ts::build-document-site::downloadLinksSource
  Scenario: download links include the source archive alongside PDF and Word when present
    When the site is built with source downloads enabled
    Then the download line links the source archive beside the PDF

  @test:scripts/build-document-site.test.ts::build-document-site::pdfViewEye
  Scenario: PDF downloads offer an inline view link beside the download link
    When download links are rendered for a PDF
    Then an inline view eye link accompanies the PDF download

  @test:scripts/build-document-site.test.ts::build-document-site::pdfLinkFirst
  Scenario: PDF download links appear before secondary export formats
    When multiple export formats are linked
    Then the PDF link is ordered first

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::citedKeysShowAuthorYear
  Scenario: cited keys render author-year labels when bibliography metadata is available
    When citations are rendered with author-year bibliography entries
    Then each citation displays its author-year label

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::abstractLinksChapters
  Scenario: chapter mentions inside the abstract link to their chapter anchors
    When an abstract names a chapter
    Then the chapter mention links to that chapter's anchor

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::partsAreTheTopLevel
  Scenario: parts sit at the top level of the document structure and localize their labels
    When a document declares parts
    Then part headings render at top level with localized volume labels

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::partPagesAndAnnexParts
  Scenario: part pages and annex parts render Vol 0, roman volume numbers, and per-part pages
    When Vol 0, numbered volumes and unnumbered annex parts are rendered
    Then each part receives its heading, scope summary, volume directory and part page

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::abstractTexProse
  Scenario: TeX punctuation in abstracts converts outside math spans while keeping math intact
    When an abstract contains TeX ties and dashes inside and outside math
    Then prose punctuation converts to Unicode while math expressions remain untouched

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::frontMatterAuthorsAbstract
  Scenario: frontMatter renders escaped authors, date and math-enabled abstract
    When frontMatter renders authors, date and abstract with inline math
    Then escaped authors, date and KaTeX-marked abstract appear inside .fa-front

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::frontMatterAuthorEmailIcon
  Scenario: frontMatter renders each author's email as an accessible mailto icon beside their name
    When frontMatter renders authors with parallel paper.emails entries
    Then authors with an email carry a .fa-author-mail mailto SVG link and others stay plain text

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::frontMatterOnATranslatedPage
  Scenario: frontMatter marks an untranslated abstract in its source language on a translated page
    When frontMatter renders with a localized heading and untranslatedFrom
    Then the localized heading and .fa-untranslated language wrapper are emitted

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::contentsBesideTheTitleAbstractUnder
  Scenario: titleWithContents places the contents card beside the title and the abstract full-width below
    When front matter and a contents card are combined by titleWithContents
    Then the grid holds the title and contents side by side with the abstract spanning below

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::themedPageDeclaresItsLanguages
  Scenario: themedDocumentPage declares available_locales and translation_status in front matter
    When a themed page is generated with translation metadata
    Then available_locales and translation_status are written to front matter

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::frontMatterShowsTheVersionDateNotTheManifestDate
  Scenario: frontMatter displays the build version date and commit rather than the static manifest date
    When frontMatter receives a DocumentVersion
    Then the version date and commit appear and the older manifest date is omitted

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::frontMatterLinksTheCommit
  Scenario: frontMatter links the short commit hash to the GitHub commit URL
    When frontMatter receives a DocumentVersion with commitUrl
    Then the commit code links to that commit URL

  @test:scripts/build-document-site.test.ts::paper_content:_math,_glossary_directives_and_citations_(owner,_2026-10-05)::documentVersionIsNeverOlderThanHead
  Scenario: documentVersion reports a date never older than HEAD
    When documentVersion inspects the current git checkout
    Then its date matches HEAD and includes the commit metadata

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::splitBlocksKeepsInBlockHeadings
  Scenario: splitBlocks keeps headings that live inside a block together with that block
    When a block contains internal headings
    Then splitBlocks keeps those headings inside the block rather than the shell

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::splitChaptersKeepsLeads
  Scenario: splitChapters retains chapter lead prose before the first section
    When a chapter has lead prose before its sections
    Then splitChapters preserves the lead prose in its chapter payload

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::splitBlocksMovesFrameOpenerFromPreviousBlock
  Scenario: splitBlocks moves a preceding frame opener into the framed block so markup balances
    When a figure or table frame opener precedes the next block anchor
    Then splitBlocks moves the opener into the framed block

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::contentsListsNumberedFigureCaptionBelow
  Scenario: contents lists numbered figures whose captions appear below the figure
    When a numbered figure places its caption below the image
    Then the Contents card lists the figure with its caption

  @test:scripts/build-document-site.test.ts::lazy_pages:_the_block_text_as_data_(bean_v433)::partHeadingOnLazyShellAndHydrated
  Scenario: part headings appear on both the lazy shell and the hydrated single-page document
    When a document with parts is built lazily
    Then part headings are present in both the lazy shell and index.hydrated.html

  @test:scripts/build-document-site.test.ts::a_block_that_cannot_load_links_to_its_own_page_(bean_qou-ur83)::blockIriIndex:_one_shared_directory,_and_only_the_blocks_elsewhere_spelled_out
  Scenario: blockIriIndex records one shared directory and only spells out blocks hosted elsewhere
    When blockIriIndex indexes block pages sharing a common directory plus outliers
    Then the shared base is stored once and only non-default locations are listed

  @test:scripts/build-document-site.test.ts::a_block_that_cannot_load_links_to_its_own_page_(bean_qou-ur83)::sourceUrlOf:_the_.md_the_node_names,_on_the_forge,_only_with_a_repository
  Scenario: sourceUrlOf builds a forge source URL only when repository metadata is present
    When sourceUrlOf resolves a block's markdown source with and without a repo URL
    Then it returns the forge link with a repo URL and undefined without one

  @test:scripts/build-document-site.test.ts::a_block_that_cannot_load_links_to_its_own_page_(bean_qou-ur83)::the_loader_carries_the_index_of_own_pages_and_no_longer_leaves_for_the_whole_document_on_a_failed_fetch_over_http
  Scenario: the lazy loader carries the block-page index and links failed blocks instead of redirecting to the full hydrated page
    When a lazy page script is emitted
    Then it embeds the own-page fallback index rather than leaving for the monolithic hydrated page on a single fetch error

  @test:scripts/build-document-site.test.ts::outlineTitle::shows_a_title's_inline_math_as_plain_text,_so_the_outline_never_shows_raw_TeX
  Scenario: outlineTitle converts inline math to readable plain text so the outline never shows raw TeX
    When outlineTitle formats a heading containing inline TeX math
    Then the resulting outline label contains readable plain text instead of raw TeX

