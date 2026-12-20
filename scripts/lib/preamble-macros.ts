/**
 * KaTeX macros from a paper's own LaTeX preamble. Shared by the two site
 * builders (`build-folio-site.ts`, `build-document-site.ts`), which import
 * each other in one direction only, so it lives here rather than in either.
 *
 * @module scripts/lib/preamble-macros
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The brace-balanced group starting at `s[i] === "{"`; returns its body and the index after it. */
function group(s: string, i: number): [string, number] | undefined {
  if (s[i] !== "{") return undefined;
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "\\") { j++; continue; }
    if (s[j] === "{") depth++;
    else if (s[j] === "}" && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  return undefined;
}

/**
 * KaTeX macros from a paper's own LaTeX preamble (`folio/<paper>/latex/*.tex`):
 * `\newcommand` / `\renewcommand` / `\providecommand` (with or without an
 * argument count) and `\DeclareMathOperator`. qou defines `\pp` there and
 * deliberately NOT in the manifest's `macros`, so without this 46 equations
 * reached the reader as "undefined control sequence". The manifest wins on a
 * name both define. A definition this cannot parse is skipped, not guessed.
 */
export function preambleMacros(paperDir: string): Record<string, string> {
  const dir = join(paperDir, "latex");
  const out: Record<string, string> = {};
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".tex")).sort()) {
    const src = readFileSync(join(dir, f), "utf-8").replace(/(^|[^\\])%.*$/gm, "$1");
    const re = /\\(newcommand|renewcommand|providecommand|DeclareMathOperator)\*?\s*\{?\s*(\\[A-Za-z]+)\s*\}?/g;
    for (let m = re.exec(src); m; m = re.exec(src)) {
      let i = re.lastIndex;
      while (src[i] === " ") i++;
      if (src[i] === "[") i = src.indexOf("]", i) + 1; // argument count: KaTeX infers #1… from the body
      while (src[i] === " ") i++;
      if (src[i] === "[") break; // an optional-argument default: not representable, skip the rest safely
      const g = group(src, i);
      if (!g) continue;
      out[m[2]!] = m[1] === "DeclareMathOperator" ? `\\operatorname{${g[0]}}` : g[0];
      re.lastIndex = g[1];
    }
  }
  return out;
}
