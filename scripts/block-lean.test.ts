import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { usePipelinePluginRegistry } from "@litlfred/cat-harness-tools/pipeline/pipeline-plugins.js";
import { ContributionRegistry } from "@litlfred/cat-harness-tools/schemas/content/contributions.ts";

import { leanLinks } from "./build-document-site.ts";
import { blockLean, declOf, docsFromIndex, kgIndex, nodeFromIndex, leanDocs, leanDocsAll, leanDocsSearch, linkFromPage, ownLakePackages, pagesUrlOf, readDocsIndex, staticIndex, visualiserRoute } from "./block-lean.ts";

describe("block-lean: the ∀ icon's facts (owner, 2026-11-19)", () => {
  test("a lean.ref names its declaration, package prefix or not", () => {
    expect(declOf("qou:QOU.Torsion.lifting_exists")).toBe("QOU.Torsion.lifting_exists");
    expect(declOf("QOU.A.b")).toBe("QOU.A.b");
    expect(declOf(undefined)).toBeUndefined();
    expect(declOf("qou:has space")).toBeUndefined();
  });

  test("the KG viewer is opened at the declaration, in its module", () => {
    const idx = kgIndex({ modules: [{ name: "QOU.A" }, { name: "QOU.B" }] }, [["QOU.A.x", 0, 0], ["QOU.B.y", 1, 2]]);
    const m = docsFromIndex(idx, "lean", new Set(["QOU.B.y", "QOU.Missing"]));
    expect(m.get("QOU.B.y")).toBe("lean/#/m/QOU.B/QOU.B.y");
    expect(m.has("QOU.Missing")).toBe(false);
  });

  test("a thin-page render links a paged declaration's page and node, else its module page's anchor (owner, 2026-11-28)", () => {
    const idx = kgIndex(
      { modules: [{ name: "QOU.A", page: "m/QOU.A/" }, { name: "QOU.B", page: "m/QOU.B/" }] },
      [["QOU.A.x", 0, 0, "QOU.A.x"], ["QOU.B.y", 1, 2], ["QOU.B.bad", 1, 0, "../../evil"]],
    );
    const m = docsFromIndex(idx, "en/lean/qou", new Set(["QOU.A.x", "QOU.B.y", "QOU.B.bad"]));
    expect(m.get("QOU.A.x")).toBe("en/lean/qou/d/QOU.A.x/");
    expect(m.get("QOU.B.y")).toBe("en/lean/qou/m/QOU.B/#QOU.B.y");
    // A stem that is not a safe path segment is ignored: the module anchor instead.
    expect(m.get("QOU.B.bad")).toBe("en/lean/qou/m/QOU.B/#QOU.B.bad");
    expect(nodeFromIndex(idx, "en/lean/qou", "QOU.A.x")).toEqual({
      node: "en/lean/qou/data/d/QOU.A.x.jsonld",
      module: "en/lean/qou/data/m/QOU.A.jsonld",
      render: "en/lean/qou/lean-decl.js",
      css: "en/lean/qou/style.css",
    });
    expect(nodeFromIndex(idx, "en/lean/qou", "QOU.B.y")).toBeUndefined();
    expect(linkFromPage("en/quantum-observable-universe", "en/lean/qou/data/d/QOU.A.x.jsonld")).toBe("../lean/qou/data/d/QOU.A.x.jsonld");
  });

  test("doc-gen4's static HTML is the fallback, and a link out of the render is refused", () => {
    const idx = staticIndex({ declarations: { "A.b": { docLink: "./A.html#A.b" }, "A.c": { docLink: "../x.html" }, "A.d": { docLink: "https://x" } } });
    const m = docsFromIndex(idx, "lean", new Set(["A.b", "A.c", "A.d"]));
    expect([...m]).toEqual([["A.b", "lean/A.html#A.b"]]);
  });

  test("a site-root link is made relative to the page, keeping its fragment", () => {
    expect(linkFromPage("en/qou", "lean/#/m/QOU.B/QOU.B.y")).toBe("../../lean/#/m/QOU.B/QOU.B.y");
    expect(linkFromPage("en/qou", "lean/A.html#A.b")).toBe("../../lean/A.html#A.b");
  });

  test("the mounted render is read first, and its KG form before its static one", async () => {
    const mount = mkdtempSync(join(tmpdir(), "block-lean-"));
    try {
      expect(await readDocsIndex({ route: "lean", mount })).toBeUndefined();
      mkdirSync(join(mount, "declarations"), { recursive: true });
      writeFileSync(join(mount, "declarations", "declaration-data.bmp"), JSON.stringify({ declarations: { "A.b": { docLink: "./A.html#A.b" } } }));
      expect((await readDocsIndex({ route: "lean", mount }))?.kind).toBe("static");
      mkdirSync(join(mount, "data"), { recursive: true });
      writeFileSync(join(mount, "data", "index.json"), JSON.stringify({ modules: [{ name: "A" }] }));
      writeFileSync(join(mount, "data", "names.json"), JSON.stringify([["A.b", 0, 0]]));
      expect((await readDocsIndex({ route: "lean", mount }))?.kind).toBe("kg");
    } finally {
      rmSync(mount, { recursive: true, force: true });
    }
  });

  test("a project site's address is derived from owner/repo, never written", () => {
    expect(pagesUrlOf("Some-Owner/some.repo")).toBe("https://some-owner.github.io/some.repo");
    expect(pagesUrlOf(undefined)).toBeUndefined();
    expect(pagesUrlOf("not a repo")).toBeUndefined();
  });
});

describe("block-lean: one sub-KG per package (owner, 2026-11-24)", () => {
  test("a visualiser ref is read as a site path, as landingLinks reads it, and the _site/ form still works", () => {
    expect(visualiserRoute("lean/qou/index.html")).toBe("lean/qou");
    expect(visualiserRoute("lean/qou/")).toBe("lean/qou");
    expect(visualiserRoute("_site/lean/index.html")).toBe("lean");
    expect(visualiserRoute("/lean/index.html")).toBeUndefined();
    expect(visualiserRoute("https://x/lean/")).toBeUndefined();
    expect(visualiserRoute("lean/../x/index.html")).toBeUndefined();
    expect(visualiserRoute("lean/qou.html")).toBeUndefined();
  });

  test("a block links into the lean directory belonging to its own paper; else the first declared", () => {
    const root = mkdtempSync(join(tmpdir(), "bl-sub-"));
    const dir = (id: string, path: string, ref: string) => ({ id, path, graphTypologies: ["lean"], coverage: { visualiser: [{ ref, title: id }] } });
    writeFileSync(
      join(root, "fx.json"),
      JSON.stringify({
        name: "fx",
        directories: [
          dir("lean-docs", "lean/", "lean/index.html"),
          dir("lean", "folio/paper-a/lean/", "lean/a/index.html"),
          dir("lean-b", "folio/paper-b/lean/", "_site/lean/b/index.html"),
          { id: "other", path: "x/", graphTypologies: ["docs"] },
        ],
      }),
    );
    expect(leanDocsAll(root).map((e) => [e.route, e.path])).toEqual([["lean", "lean"], ["lean/a", "folio/paper-a/lean"], ["lean/b", "folio/paper-b/lean"]]);
    expect(leanDocs(root, join(root, "folio", "paper-b"))?.route).toBe("lean/b");
    expect(leanDocs(root, join(root, "folio", "paper-a"))?.route).toBe("lean/a");
    expect(leanDocs(root, join(root, "folio", "paper-c"))?.route).toBe("lean");
    expect(leanDocs(root)?.route).toBe("lean");
  });

  test("a declaration of another package links into that package's render (owner, 2026-11-28)", async () => {
    // A Fred2005 block formalised by UGB.GrobnerShirshov.NormalFormBasis got no
    // rendered link: only its own paper's render was searched.
    const root = mkdtempSync(join(tmpdir(), "bl-cross-"));
    try {
      const dir = (id: string, path: string, ref: string) => ({ id, path, graphTypologies: ["lean"], coverage: { visualiser: [{ ref, title: id }] } });
      writeFileSync(join(root, "fx.json"), JSON.stringify({ name: "fx", directories: [dir("lean-a", "folio/paper-a/lean/", "lean/a/index.html"), dir("lean-b", "folio/paper-b/lean/", "lean/b/index.html")] }));
      const render = (path: string, mod: string, names: string[]) => {
        mkdirSync(join(root, path, "data"), { recursive: true });
        writeFileSync(join(root, path, "data", "index.json"), JSON.stringify({ modules: [{ name: mod }] }));
        writeFileSync(join(root, path, "data", "names.json"), JSON.stringify(names.map((n) => [n, 0, 0])));
      };
      render("folio/paper-a/lean", "A.M", ["A.M.x"]);
      render("folio/paper-b/lean", "B.M", ["B.M.y"]);
      const ctx = await leanLinks(root, join(root, "_site"), "paper-a", { actions: false }, join(root, "folio", "paper-a"));
      expect(ctx.docs?.("A.M.x")).toBe("../../lean/a/#/m/A.M/A.M.x");
      expect(ctx.docs?.("B.M.y")).toBe("../../lean/b/#/m/B.M/B.M.y");
      expect(ctx.docs?.("C.z")).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("a volume with no Lean package of its own links into the packages' renders, from a staged tree (owner, 2027-01-01)", async () => {
    // Every block of qou's five volumes lost its compiled link: the staged
    // tree was read as one pinned index, for the page that LISTS the packages.
    const root = mkdtempSync(join(tmpdir(), "bl-volume-"));
    try {
      const dir = (id: string, path: string, ref: string) => ({ id, path, graphTypologies: ["lean"], coverage: { visualiser: [{ ref, title: id }] } });
      writeFileSync(join(root, "fx.json"), JSON.stringify({ name: "fx", directories: [dir("store", "lean/", "en/lean/index.html"), dir("lean-a", "folio/paper-a/lean/", "en/lean/a/index.html"), dir("lean-b", "folio/paper-b/lean/", "en/lean/b/index.html")] }));
      const render = (path: string, mod: string, names: string[]) => {
        mkdirSync(join(root, path, "data"), { recursive: true });
        writeFileSync(join(root, path, "data", "index.json"), JSON.stringify({ modules: [{ name: mod }] }));
        writeFileSync(join(root, path, "data", "names.json"), JSON.stringify(names.map((n) => [n, 0, 0])));
      };
      render("lean", "All", ["A.M.x", "B.M.y", "Store.only"]);
      render("stage/en/lean/a", "A.M", ["A.M.x"]);
      expect(leanDocsSearch(root, join(root, "folio", "volume")).map((e) => e.route)).toEqual(["en/lean/a", "en/lean/b"]);
      expect(leanDocsSearch(root, join(root, "folio", "paper-b")).map((e) => e.route)).toEqual(["en/lean/b", "en/lean/a"]);
      const ctx = await leanLinks(root, join(root, "_site"), "volume", { actions: false, lean: { index: join(root, "stage") } }, join(root, "folio", "volume"));
      expect(ctx.docs?.("A.M.x")).toBe("../lean/a/#/m/A.M/A.M.x");
      // Not in the staged tree: this build publishes no page for it.
      expect(ctx.docs?.("B.M.y")).toBeUndefined();
      expect(ctx.docs?.("Store.only")).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("a block's source is the declaration its full name states, with its lines, wherever the folio keeps it", () => {
    const root = mkdtempSync(join(tmpdir(), "bl-src-"));
    try {
      const put = (p: string, t: string) => { mkdirSync(join(root, p, ".."), { recursive: true }); writeFileSync(join(root, p), t); };
      put("folio/lib/lean/L/Wrong.lean", "theorem Other.sum : True := trivial\n");
      put("folio/lib/lean/L/Right.lean", "namespace L.Grid\n\n/-- The sum. -/\ntheorem sum : 1 = 1 := by\n  rfl\n\nend L.Grid\n");
      put("folio/volume/ch/thm.lean", "theorem L.stated : True := trivial\n");
      const lib = join(root, "folio/lib/lean");
      const at = { base: root, repoUrl: "https://github.com/o/r", commit: "0123456" };
      const dep = { root: join(root, "dep/Sub"), base: join(root, "dep"), repoUrl: "https://github.com/o/fork", commit: "abcdef0" };
      put("dep/Sub/M.lean", "theorem Moved.x : True :=\n  trivial\n");
      const source = (ref: string) => blockLean({ kind: "theorem", label: "thm:x", lean: { ref, validation: "leanok" } } as never, join(root, "folio/volume/ch/thm-proof.ts"), join(root, "folio/volume"), root, { ...at, sources: [{ root: lib, ...at }, dep] })?.source;
      const blob = "https://github.com/o/r/blob/0123456/folio";
      expect(source("l:L.Grid.sum")).toBe(`${blob}/lib/lean/L/Right.lean#L3-L5`);
      expect(source("l:L.stated")).toBe(`${blob}/volume/ch/thm.lean#L1`);
      expect(source("l:Moved.x")).toBe("https://github.com/o/fork/blob/abcdef0/Sub/M.lean#L1-L2");
      expect(source("l:L.Right")).toBe(`${blob}/lib/lean/L/Right.lean`);
      expect(source("l:L.Grid.absent")).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("only the folio owner's pinned git dependencies are read for source", () => {
    const rev = "0123456789abcdef0123456789abcdef01234567";
    const p = (url: string, more = {}) => ({ type: "git", url, rev, subDir: null, ...more });
    expect(ownLakePackages({ packages: [p("https://github.com/O/fork", { subDir: "Sub" }), p("https://github.com/other/mathlib4"), p("https://github.com/o/x.git"), p("https://github.com/o/y", { rev: "main" }), p("https://github.com/o/z", { subDir: "../up" }), { type: "path", dir: "../a" }] }, "o")).toEqual([
      { url: "https://github.com/O/fork", rev, subDir: "Sub" },
      { url: "https://github.com/o/x", rev },
    ]);
    expect(ownLakePackages(undefined, "o")).toEqual([]);
  });

  test("a volume's status is read from the file found, not left at the hand-set value", () => {
    const root = mkdtempSync(join(tmpdir(), "bl-status-"));
    const reg = new ContributionRegistry();
    reg.register({ name: "fx", pipelinePlugins: [{ kind: "lean-coverage", implementation: { resolveLeanFile: () => null, leanFileStatus: () => ({ sorryFree: true, validation: "leanok" }), computeStats: () => ({}) } }] } as never);
    usePipelinePluginRegistry(reg);
    try {
      const lib = join(root, "folio/lib/lean");
      mkdirSync(lib, { recursive: true });
      writeFileSync(join(lib, "A.lean"), "def Hadron := 1\n");
      const status = (ref: string) => blockLean({ kind: "definition", label: "def:x", lean: { ref, validation: "not_checked" } } as never, join(root, "folio/volume/ch/x.ts"), join(root, "folio/volume"), root, { sources: [{ root: lib, base: root }] })?.status;
      expect(status("l:Hadron")).toBe("compiled");
      expect(status("l:Absent")).toBe("drafted");
    } finally {
      usePipelinePluginRegistry(undefined);
      rmSync(root, { recursive: true, force: true });
    }
  });
});
