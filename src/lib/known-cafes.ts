// Reuse cafe locations Tailwise already knows before asking OpenStreetMap.
// Club routes keep returning to the same cafes, and small independents
// (E'DO Coffee) often aren't in OSM at all — but once one route has the cafe
// pinned, every later route to it should get the pin for free.

import { cafePositionOnRoute } from "@/lib/geo-utils";
import type { Coordinate } from "@/lib/types";

export interface KnownCafe {
  name: string;
  lat: number;
  lng: number;
}

/** Same gate the OSM geocoder and the route API use. */
export const MAX_OFF_ROUTE_METERS = 1000;

// Words that say "this is a cafe" rather than which cafe it is.
const FILLER = new Set([
  "the", "cafe", "coffee", "co", "tea", "tearoom", "tearooms",
  "room", "rooms", "shop", "and", "at",
]);

function tokens(name: string): string[] {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // café → cafe
    .toLowerCase()
    .replace(/['‘’`]/g, "") // E’DO → edo, Surfin' → surfin
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
}

/** Distinctive words of a cafe name. */
function core(name: string): Set<string> {
  return new Set(tokens(name).filter((t) => !FILLER.has(t)));
}

/**
 * Loose name match: one name's distinctive words are all in the other's.
 * "E’DO Coffee" ~ "EDO cafe" ~ "E'DO"; "Church Farm" ~ "Church Farm Cafe (Aldbury)".
 * Deliberately generous — the distance-to-route gate does the real filtering.
 */
export function cafeNamesMatch(a: string, b: string): boolean {
  const ca = core(a);
  const cb = core(b);
  if (ca.size === 0 || cb.size === 0) return false;
  const [small, large] = ca.size <= cb.size ? [ca, cb] : [cb, ca];
  for (const t of small) if (!large.has(t)) return false;
  return true;
}

/**
 * Choose among candidate locations for one cafe: only those within
 * MAX_OFF_ROUTE_METERS of the polyline count, and of those the one nearest
 * halfway round wins — the cafe stop on a club loop is the turnaround point.
 * Distance-to-route alone can't do this: Biggleswade routes pass Surfin'
 * Ampthill 22m away at 26% before reaching Surfin' Biggleswade (28m, 51%).
 */
export function pickCafeLocation(
  candidates: { lat: number; lng: number }[],
  routeCoords: Coordinate[]
): { lat: number; lng: number } | null {
  let best: { lat: number; lng: number } | null = null;
  let bestFromHalfway = Infinity;
  for (const loc of candidates) {
    const pos = cafePositionOnRoute(routeCoords, loc);
    if (pos.offRouteMeters > MAX_OFF_ROUTE_METERS) continue;
    const fromHalfway = Math.abs(pos.percent - 0.5);
    if (fromHalfway < bestFromHalfway) {
      bestFromHalfway = fromHalfway;
      best = loc;
    }
  }
  return best;
}

/** Best known location for `name` on this route, or null. */
export function findKnownCafe(
  name: string,
  routeCoords: Coordinate[],
  known: KnownCafe[]
): { lat: number; lng: number } | null {
  const matches = known
    .filter((cafe) => cafeNamesMatch(name, cafe.name))
    .map((cafe) => ({ lat: cafe.lat, lng: cafe.lng }));
  return pickCafeLocation(matches, routeCoords);
}

/** Flatten stored route rows (single-cafe columns or multi-cafe JSON) into named locations. */
export function knownCafesFromRows(
  rows: {
    cafeStop: string | null;
    cafeLat: number | null;
    cafeLng: number | null;
    cafeStops: unknown;
  }[]
): KnownCafe[] {
  const out: KnownCafe[] = [];
  for (const r of rows) {
    if (Array.isArray(r.cafeStops)) {
      for (const s of r.cafeStops as { name?: unknown; lat?: unknown; lng?: unknown }[]) {
        if (typeof s?.name === "string" && typeof s.lat === "number" && typeof s.lng === "number") {
          out.push({ name: s.name, lat: s.lat, lng: s.lng });
        }
      }
    } else if (r.cafeStop && r.cafeLat != null && r.cafeLng != null) {
      // Single-cafe columns hold the first cafe's location.
      out.push({ name: r.cafeStop.split(",")[0].trim(), lat: r.cafeLat, lng: r.cafeLng });
    }
  }
  return out;
}
