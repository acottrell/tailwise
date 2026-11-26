// Builds the admin "new route submitted" email. Every interpolated value is
// HTML-escaped: the Strava route name isn't sanitised on our side at all.

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface NotificationInput {
  routeName: string;
  stravaUrl: string;
  submitter: string | null;
  routeId: string;
  appUrl: string;
  /** Cafe names the geocoder couldn't place near the route. */
  unplacedCafes: string[];
}

export function buildNotificationEmail(input: NotificationInput): {
  subject: string;
  html: string;
} {
  const { routeName, stravaUrl, submitter, routeId, appUrl, unplacedCafes } = input;
  const name = escapeHtml(routeName);
  const strava = escapeHtml(stravaUrl);
  const preview = escapeHtml(`${appUrl}/route/${routeId}`);
  const admin = escapeHtml(`${appUrl}/admin`);

  const cafeWarning =
    unplacedCafes.length > 0
      ? `
        <p style="padding:10px 12px;background:#fff7e6;border-left:3px solid #f59e0b">
          <strong>⚠️ Cafe not found on map:</strong> ${unplacedCafes.map(escapeHtml).join(", ")}<br>
          No pin or mile marker until it has a location. Grab the pin coords from
          Google Maps (<code>!3d&lt;lat&gt;!4d&lt;lng&gt;</code> in the URL, not the <code>@</code>) and run:<br>
          <code>npx tsx --env-file=.env.local scripts/set-cafe-location.ts ${escapeHtml(routeId)} &lt;lat&gt; &lt;lng&gt;</code>
        </p>`
      : "";

  const subject =
    `New route submission: ${routeName}` +
    (unplacedCafes.length > 0 ? " — cafe needs location" : "");

  const html = `
        <p>A new route has been submitted to Tailwise.</p>${cafeWarning}
        <ul>
          <li><strong>Route:</strong> ${name}</li>
          <li><strong>Strava:</strong> <a href="${strava}">${strava}</a></li>
          <li><strong>Preview:</strong> <a href="${preview}">${name} on Tailwise</a></li>
          ${submitter ? `<li><strong>Submitted by:</strong> ${escapeHtml(submitter)}</li>` : ""}
        </ul>
        <p><a href="${admin}">Review in admin</a></p>
      `;

  return { subject, html };
}
