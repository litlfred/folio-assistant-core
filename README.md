# cat/folio-assistant-core/lcc-records

This is a **state branch**: an orphan branch whose tip is the current store of `linked-data-records/` in folio-assistant-core. It is never merged into `main`.

It holds the Library of Congress Classification records for Class Q (Q, QA, QB, QC) exactly as the LC Linked Data Service served them (`https://id.loc.gov/authorities/classification/<code>.json`, JSON-LD in MADS/RDF and SKOS), one file per record, plus `crawl-log.json` with the route, roots, time and any failures.

- Written by `scripts/lcc-lod-sync.py crawl` (add `--refresh` to re-fetch); never hand-edited.
- Read by `scripts/lcc-lod-sync.py derive`, which writes `linked-data/lcc/lcc-class-q.linked-classification.json` on main with each record's SHA-256.
- Mounted with `bun run cat state:mount`.

Terms: US government work (Library of Congress), no copyright restriction in the US.
