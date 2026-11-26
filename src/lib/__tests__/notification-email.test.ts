import { describe, it, expect } from "vitest";
import { buildNotificationEmail } from "../notification-email";

const base = {
  routeName: "E'DO West back",
  stravaUrl: "https://www.strava.com/routes/3559962497380839286",
  submitter: "Aaron",
  routeId: "FY1QjEGTOJh_rg736kbT3",
  appUrl: "https://tailwise.cc",
  unplacedCafes: [] as string[],
};

describe("buildNotificationEmail", () => {
  it("has no cafe warning when every cafe was placed", () => {
    const { subject, html } = buildNotificationEmail(base);
    expect(subject).toBe("New route submission: E'DO West back");
    expect(html).not.toContain("Cafe not found");
  });

  it("flags unplaced cafes in subject and body with the fix command", () => {
    const { subject, html } = buildNotificationEmail({
      ...base,
      unplacedCafes: ["E'DO Coffee"],
    });
    expect(subject).toBe("New route submission: E'DO West back — cafe needs location");
    expect(html).toContain("Cafe not found on map:</strong> E&#39;DO Coffee");
    expect(html).toContain(
      "scripts/set-cafe-location.ts FY1QjEGTOJh_rg736kbT3 &lt;lat&gt; &lt;lng&gt;"
    );
  });

  it("lists several unplaced cafes", () => {
    const { html } = buildNotificationEmail({
      ...base,
      unplacedCafes: ["The Forge", "Cedars Cafe"],
    });
    expect(html).toContain("The Forge, Cedars Cafe");
  });

  it("escapes HTML in the Strava route name and submitter", () => {
    const { html } = buildNotificationEmail({
      ...base,
      routeName: '<img src=x onerror="alert(1)">',
      submitter: "<b>x</b>",
    });
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>x</b>");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });
});
