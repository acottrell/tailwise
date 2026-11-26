// Forgiving text comparison for cafe and route names. Riders won't type the
// apostrophe in E’DO, the accent in Café, or the hyphen in E-DO.

/** Lowercase, accents and apostrophes removed: "Café E’DO" → "cafe edo". */
export function foldText(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // café → cafe
    .toLowerCase()
    .replace(/['‘’`]/g, ""); // E’DO → edo, Surfin' → surfin
}

/** Letters and digits only, for substring search: "E'DO Coffee" → "edocoffee". */
export function searchKey(s: string): string {
  return foldText(s).replace(/[^a-z0-9]/g, "");
}
