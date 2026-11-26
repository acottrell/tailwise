/**
 * Input sanitization for user-submitted strings.
 * Defence against stored XSS — all user text is stripped of HTML
 * and validated against a strict character allowlist.
 */

const HTML_TAG_RE = /<[^>]*>/g;
// Letters from any script (é, ü, ñ…) plus their combining marks, digits and a
// small set of punctuation. < and > stay out, so nothing can open a tag.
const ALLOWED_CHARS_RE = /^[\p{L}\p{M}0-9\s\-,.'"&()/!@£€:;]+$/u;

/**
 * Phones and Google Maps swap in "smart" punctuation (E’DO, “Frisky”, —), so a
 * pasted name never matches what a rider would type. Fold it to plain ASCII.
 */
function normalizePunctuation(input: string): string {
  return input
    .normalize("NFC")
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/ /g, " ");
}

/**
 * Normalise punctuation, strip HTML tags, trim whitespace, enforce max length.
 */
export function sanitize(input: string, maxLength: number): string {
  return normalizePunctuation(input)
    .replace(HTML_TAG_RE, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Returns true if the string contains only safe characters.
 */
export function isSafeText(input: string): boolean {
  return ALLOWED_CHARS_RE.test(input);
}

/**
 * Sanitize and validate — returns null if input contains unsafe characters.
 */
export function sanitizeOrReject(
  input: string,
  maxLength: number
): string | null {
  const clean = sanitize(input, maxLength);
  if (!clean) return null;
  if (!isSafeText(clean)) return null;
  return clean;
}

/**
 * Validate a Strava route URL strictly.
 */
const STRAVA_URL_RE = /^https:\/\/(www\.)?strava\.com\/routes\/\d+$/;
const STRAVA_APP_LINK_RE = /^https:\/\/strava\.app\.link\/[a-zA-Z0-9_-]+$/;

export function isValidStravaUrl(url: string): boolean {
  return STRAVA_URL_RE.test(url) || STRAVA_APP_LINK_RE.test(url);
}

export function isStravaAppLink(url: string): boolean {
  return STRAVA_APP_LINK_RE.test(url);
}
