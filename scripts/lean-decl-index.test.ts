import { describe, expect, test } from "bun:test";

import { leanDeclsOf } from "./lean-decl-index.ts";

const at = (src: string) => Object.fromEntries([...leanDeclsOf(src)].map(([n, a]) => [n, [a.line, a.end]]));

describe("lean-decl-index: where a declaration is written, by its full name", () => {
  test("namespaces and sections qualify a name, and _root_ leaves them", () => {
    expect(at("namespace A.B\nsection S\ntheorem x : True := trivial\nend S\nnamespace C\ndef y := 1\nend C\nend A.B\nlemma z : True := trivial\nnamespace D\ntheorem _root_.E.w : True := trivial\nend D")).toEqual({
      "A.B.x": [3, 3], "A.B.C.y": [6, 6], z: [9, 9], "E.w": [11, 11],
    });
  });

  test("the lines run from the doc comment and attributes to the end of the proof", () => {
    const src = ["open Nat", "", "/-- Two", "lines. -/", "-- Ref: [x] §3", "@[simp]", "theorem x (n : Nat) :", "    n = n := by", "  -- a note", "  rfl", "", "/-- Next. -/", "def y : Nat → Nat", "| 0 => 0", "| n+1 => n", "", "#eval y 1"].join("\n");
    expect(at(src)).toEqual({ x: [3, 10], y: [12, 15] });
  });

  test("a keyword in a comment or a string declares nothing; primes and universes are read", () => {
    expect(at('/- theorem no : True\n/- def nested := 1 -/\nnamespace N -/\ndef s := "\ntheorem no2"\ntheorem x\' : True := trivial\ntheorem u.{v} : True := trivial\nalias k := u')).toEqual({ s: [4, 5], "x'": [6, 6], u: [7, 7], k: [8, 8] });
  });
});
