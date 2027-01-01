/**
 * lean-decl-index — where each Lean declaration under a Lake root is written:
 * its file and its first and last line, by its FULL name.
 *
 * A block's ∀ panel links its declaration's source and shows it whole
 * (statement and proof). That needs the exact declaration: a last-segment
 * search (`anomalies`) finds the first file that happens to define the same
 * short name, so names are resolved through `namespace` / `section` / `end`.
 * No Lean is run. A name the scan does not find is absent, never guessed.
 *
 * @module folio-assistant-core/scripts/lean-decl-index
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A declaration's place: absolute file, and 1-based lines from its doc comment or attributes to the end of its proof. */
export interface LeanDeclAt {
  file: string;
  line: number;
  end: number;
}

/** The source with comments and strings blanked, line structure kept, so a keyword in prose is not read as code. */
export function blankLeanText(src: string): string {
  const out: string[] = [];
  const blank = (s: string) => s.replace(/[^\n]/g, " ");
  let i = 0;
  const re = /--|\/-|"|'(?:\\.[^'\n]*|[^\\'\n])'/g;
  while (i < src.length) {
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) break;
    out.push(src.slice(i, m.index));
    let j = m.index + m[0].length;
    if (m[0] === "--") {
      const n = src.indexOf("\n", j);
      j = n < 0 ? src.length : n;
    } else if (m[0] === "/-") {
      const c = /\/-|-\//g;
      c.lastIndex = j;
      let depth = 1;
      for (let x = c.exec(src); ; x = c.exec(src)) {
        if (!x) { j = src.length; break; }
        depth += x[0] === "/-" ? 1 : -1;
        if (depth === 0) { j = c.lastIndex; break; }
      }
    } else if (m[0] === '"') {
      while (j < src.length && src[j] !== '"') j += src[j] === "\\" ? 2 : 1;
      j = Math.min(j + 1, src.length);
    }
    out.push(blank(src.slice(m.index, j)));
    i = j;
  }
  out.push(src.slice(i));
  return out.join("");
}

const MODS = String.raw`(?:@\[[^\]]*\]\s*)*(?:(?:private|protected|public|noncomputable|partial|unsafe|nonrec|scoped|local|meta)\s+)*`;
const DECL = new RegExp(String.raw`^\s*${MODS}(?:theorem|lemma|def|abbrev|structure|class\s+inductive|class|instance|inductive|axiom|opaque|alias|irreducible_def)\s+((?:«[^»]*»|[^\s:({\[⦃«,])+)`);
/** A line that begins another command, so the declaration before it has ended. */
const COMMAND = new RegExp(
  String.raw`^(?:@\[|#|(?:private|protected|public|noncomputable|partial|unsafe|nonrec|scoped|local|meta|theorem|lemma|def|abbrev|structure|class|instance|inductive|axiom|opaque|example|namespace|section|end|open|variable|universe|set_option|attribute|import|export|mutual|omit|include|macro|macro_rules|syntax|notation|infix|infixl|infixr|prefix|postfix|elab|elab_rules|declare_syntax_cat|initialize|builtin_initialize|run_cmd|deriving\s+instance|alias|irreducible_def|suppress_compilation|library_note|add_decl_doc)(?![\w'.]))`,
);

/** Every named declaration of one file, by full name (the first one, when a name is written twice). */
export function leanDeclsOf(src: string): Map<string, { line: number; end: number }> {
  const raw = src.split(/\r?\n/);
  const code = blankLeanText(src).split(/\r?\n/);
  const out = new Map<string, { line: number; end: number }>();
  const scopes: string[][] = [];
  for (let i = 0; i < code.length; i++) {
    const l = code[i]!;
    const scope = /^\s*(?:(?:noncomputable|public|meta|@\[[^\]]*\])\s+)*(namespace|section|mutual|end)(?![\w'.])[ \t]*([^\s]*)/.exec(l);
    if (scope) {
      const name = scope[2] ? scope[2].split(".") : [];
      if (scope[1] === "namespace") for (const n of name) scopes.push([n]);
      else if (scope[1] === "end") for (let k = Math.max(1, name.length); k > 0; k--) scopes.pop();
      else for (let k = Math.max(1, scope[1] === "section" ? name.length : 1); k > 0; k--) scopes.push([]);
      continue;
    }
    const d = DECL.exec(l);
    if (!d) continue;
    const written = d[1]!.replace(/\.$/, ""); // `foo.{u}` names foo
    const full = written.startsWith("_root_.") ? written.slice(7) : [...scopes.flat(), written].join(".");
    if (out.has(full)) continue;
    // Up over its own attributes and doc comment: non-blank lines that are
    // comment text or an attribute/modifier line, not another command's.
    let start = i;
    while (start > 0 && /^\s*(?:@\[.*\]|(?:noncomputable|private|protected)(?:\s+(?:noncomputable|private|protected))*)\s*$/.test(code[start - 1]!)) start--;
    // A `--` note may stand between the doc comment and the declaration.
    let doc = start;
    while (doc > 0 && /^\s*--/.test(raw[doc - 1]!) && code[doc - 1]!.trim() === "") doc--;
    if (doc > 0 && raw[doc - 1]!.trimEnd().endsWith("-/") && code[doc - 1]!.trim() === "") {
      let k = doc - 1;
      while (k > 0 && !/^\s*\/-/.test(raw[k]!) && code[k]!.trim() === "") k--;
      if (/^\s*\/--/.test(raw[k]!)) start = k;
    }
    // Down to the next command, or the next comment written at the margin.
    let end = i + 1;
    while (end < code.length && !COMMAND.test(code[end]!) && !/^(?:\/-|--)/.test(raw[end]!)) end++;
    while (end > i + 1 && raw[end - 1]!.trim() === "") end--;
    out.set(full, { line: start + 1, end });
  }
  return out;
}

const byRoot = new Map<string, Map<string, LeanDeclAt>>();

/** Every declaration under a Lake root, read once per process. Build output (`.lake`, `build`) is not source. */
export function leanDeclIndex(root: string): ReadonlyMap<string, LeanDeclAt> {
  const known = byRoot.get(root);
  if (known) return known;
  const out = new Map<string, LeanDeclAt>();
  byRoot.set(root, out);
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = join(dir, e.name);
      // input-site: inert — names build-output directories only to leave them out of a walk
      if (e.isDirectory()) { if (e.name !== ".lake" && e.name !== "build") walk(p); }
      else if (e.isFile() && e.name.endsWith(".lean")) {
        for (const [name, at] of leanDeclsOf(readFileSync(p, "utf-8"))) if (!out.has(name)) out.set(name, { file: p, ...at });
      }
    }
  };
  if (existsSync(root)) walk(root);
  return out;
}
