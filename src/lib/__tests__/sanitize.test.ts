import { describe, it, expect } from "vitest";
import { sanitizeOrReject } from "../sanitize";

describe("sanitizeOrReject", () => {
  it("accepts a cafe name pasted with a curly apostrophe, stored as straight", () => {
    expect(sanitizeOrReject("E’DO Coffee", 100)).toBe("E'DO Coffee");
  });

  it("still accepts a typed straight apostrophe", () => {
    expect(sanitizeOrReject("E'DO Coffee", 100)).toBe("E'DO Coffee");
  });

  it("normalises curly double quotes, dashes and non-breaking spaces", () => {
    expect(sanitizeOrReject("“Frisky” — Wed ride", 100)).toBe(
      '"Frisky" - Wed ride'
    );
  });

  it("accepts accented letters, including decomposed forms", () => {
    expect(sanitizeOrReject("Café Siobhán", 100)).toBe("Café Siobhán");
    expect(sanitizeOrReject("Café", 100)).toBe("Café");
  });

  it("allows multiple cafes separated by commas", () => {
    expect(sanitizeOrReject("E’DO Coffee, Café Rouge", 100)).toBe(
      "E'DO Coffee, Café Rouge"
    );
  });

  it("strips HTML tags", () => {
    expect(sanitizeOrReject("<b>Surfin'</b>", 100)).toBe("Surfin'");
  });

  it("rejects stray angle brackets and other unsafe characters", () => {
    expect(sanitizeOrReject("a < b", 100)).toBeNull();
    expect(sanitizeOrReject("cafe > shop", 100)).toBeNull();
    expect(sanitizeOrReject("x=`y`", 100)).toBeNull();
    expect(sanitizeOrReject("{{ evil }}", 100)).toBeNull();
  });

  it("rejects empty input", () => {
    expect(sanitizeOrReject("   ", 100)).toBeNull();
  });
});
