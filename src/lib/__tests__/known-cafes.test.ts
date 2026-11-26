import { describe, it, expect } from "vitest";
import { cafeNamesMatch, findKnownCafe, knownCafesFromRows, KnownCafe } from "../known-cafes";
import type { Coordinate } from "../types";

describe("cafeNamesMatch", () => {
  it("ignores apostrophe style, case and filler words", () => {
    expect(cafeNamesMatch("E’DO Coffee", "E'DO Coffee")).toBe(true);
    expect(cafeNamesMatch("EDO cafe", "E'DO Coffee")).toBe(true);
    expect(cafeNamesMatch("e'do", "E’DO Coffee")).toBe(true);
    expect(cafeNamesMatch("Surfin", "Surfin' Cafe")).toBe(true);
  });

  it("ignores accents", () => {
    expect(cafeNamesMatch("Café Norsk", "Norsk")).toBe(true);
  });

  it("matches when one name adds a place qualifier", () => {
    expect(cafeNamesMatch("Church Farm", "Church Farm Cafe (Aldbury)")).toBe(true);
  });

  it("rejects different cafes", () => {
    expect(cafeNamesMatch("Church Farm Cafe", "Manor Farm Cafe")).toBe(false);
    expect(cafeNamesMatch("Norsk", "E'DO Coffee")).toBe(false);
  });

  it("never matches on filler words alone", () => {
    expect(cafeNamesMatch("The Coffee Shop", "E'DO Coffee")).toBe(false);
  });
});

// A straight east-west route along lat 52.0, lng -0.80 → -0.70 (~6.8km).
const route: Coordinate[] = Array.from({ length: 51 }, (_, i) => ({
  lat: 52.0,
  lng: -0.8 + i * 0.002,
}));

describe("findKnownCafe", () => {
  it("reuses a known cafe that sits on the route", () => {
    const known: KnownCafe[] = [{ name: "E'DO Coffee", lat: 52.0003, lng: -0.75 }];
    expect(findKnownCafe("E’DO Coffee", route, known)).toEqual({ lat: 52.0003, lng: -0.75 });
  });

  it("ignores a same-named cafe more than 1km from the route", () => {
    const known: KnownCafe[] = [{ name: "Surfin' Cafe", lat: 52.2, lng: -0.75 }];
    expect(findKnownCafe("Surfin' Cafe", route, known)).toBeNull();
  });

  it("picks the same-named branch nearest halfway, even if another is closer to the line", () => {
    const known: KnownCafe[] = [
      { name: "Surfin' Cafe", lat: 52.0001, lng: -0.785 }, // ~10m off, 15% in
      { name: "Surfin' Cafe", lat: 52.002, lng: -0.751 }, // ~220m off, ~49% in
    ];
    expect(findKnownCafe("Surfin", route, known)).toEqual({ lat: 52.002, lng: -0.751 });
  });

  it("returns null when no name matches", () => {
    const known: KnownCafe[] = [{ name: "Norsk", lat: 52.0, lng: -0.75 }];
    expect(findKnownCafe("E'DO Coffee", route, known)).toBeNull();
  });
});

describe("knownCafesFromRows", () => {
  it("reads both single-cafe columns and multi-cafe JSON", () => {
    const cafes = knownCafesFromRows([
      { cafeStop: "E'DO Coffee", cafeLat: 52.07, cafeLng: -0.78, cafeStops: null },
      {
        cafeStop: "Norsk, Church Farm Cafe (Aldbury)",
        cafeLat: 51.77,
        cafeLng: -0.93,
        cafeStops: [
          { name: "Norsk", lat: 51.77, lng: -0.93 },
          { name: "Church Farm Cafe" }, // unplaced: skipped
        ],
      },
      { cafeStop: "Nowhere", cafeLat: null, cafeLng: null, cafeStops: null },
    ]);
    expect(cafes).toEqual([
      { name: "E'DO Coffee", lat: 52.07, lng: -0.78 },
      { name: "Norsk", lat: 51.77, lng: -0.93 },
    ]);
  });
});
