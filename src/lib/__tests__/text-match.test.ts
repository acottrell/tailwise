import { describe, it, expect } from "vitest";
import { foldText, searchKey } from "../text-match";

describe("foldText", () => {
  it("lowercases and drops accents and apostrophes", () => {
    expect(foldText("Café E’DO")).toBe("cafe edo");
    expect(foldText("Surfin' Cafe")).toBe("surfin cafe");
  });
});

describe("searchKey", () => {
  it("makes every E'DO spelling search the same", () => {
    const routes = ["E'DO West back", "E’DO Coffee", "G3 E-DO COFFEE", "EDO Coffee"];
    for (const q of ["edo", "e'do", "E’DO", "e-do", "EDO"]) {
      for (const r of routes) expect(searchKey(r).includes(searchKey(q))).toBe(true);
    }
  });

  it("ignores spaces, so multi-word queries still match", () => {
    expect(searchKey("E'DO Coffee").includes(searchKey("edo coffee"))).toBe(true);
    expect(searchKey("Houghton-Conquest").includes(searchKey("houghton conquest"))).toBe(true);
  });

  it("finds accented names without typing the accent", () => {
    expect(searchKey("Café Rouge").includes(searchKey("cafe rouge"))).toBe(true);
  });

  it("is empty for punctuation-only input", () => {
    expect(searchKey(" ' - ")).toBe("");
  });
});
