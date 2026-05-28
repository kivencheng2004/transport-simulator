import type { LatLng } from "../types";

/** Haversine distance in meters between two lat/lng points. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Project a point P onto the segment AB.
 * Returns the closest point on the segment, and the parameter t in [0, 1].
 *
 * Uses a flat Euclidean approximation in lat/lng degrees — good enough for
 * the small scales (city / region) we care about. For better fidelity we
 * could project to Web Mercator, but this is adequate for snapping interactions.
 */
export function projectPointOnSegment(
  p: LatLng,
  a: LatLng,
  b: LatLng,
): { point: LatLng; t: number; distSq: number } {
  const ax = a.lng;
  const ay = a.lat;
  const bx = b.lng;
  const by = b.lat;
  const px = p.lng;
  const py = p.lat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return { point: { ...a }, t: 0, distSq: (px - ax) ** 2 + (py - ay) ** 2 };
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  const distSq = (px - cx) ** 2 + (py - cy) ** 2;
  return { point: { lat: cy, lng: cx }, t, distSq };
}

/**
 * Given a polyline `path` and an arbitrary point `p`, find the closest point
 * that lies on the polyline together with the segment index that produced it
 * and the parameter `t` along that segment.
 *
 * Returns `null` when the path has fewer than 2 vertices.
 */
export function closestPointOnPath(
  p: LatLng,
  path: LatLng[],
): { point: LatLng; segmentIndex: number; t: number; distMeters: number } | null {
  if (path.length < 2) return null;

  let best: {
    point: LatLng;
    segmentIndex: number;
    t: number;
    distSq: number;
  } | null = null;

  for (let i = 0; i < path.length - 1; i++) {
    const proj = projectPointOnSegment(p, path[i], path[i + 1]);
    if (best === null || proj.distSq < best.distSq) {
      best = { point: proj.point, segmentIndex: i, t: proj.t, distSq: proj.distSq };
    }
  }
  if (!best) return null;
  return {
    point: best.point,
    segmentIndex: best.segmentIndex,
    t: best.t,
    distMeters: distanceMeters(p, best.point),
  };
}

/**
 * Compute the *cumulative arc length* in meters from the start of `path` to
 * the projected point at (`segmentIndex`, `t`).
 *
 * Useful when we want to sort stations along a line: each station has a
 * snapped position on the polyline; ordering by arc length gives a clean
 * left-to-right sequence regardless of where the user clicked first.
 */
export function arcLengthAt(
  path: LatLng[],
  segmentIndex: number,
  t: number,
): number {
  let total = 0;
  for (let i = 0; i < segmentIndex; i++) {
    total += distanceMeters(path[i], path[i + 1]);
  }
  const seg = path[segmentIndex];
  const next = path[segmentIndex + 1];
  if (seg && next) {
    const partial = {
      lat: seg.lat + (next.lat - seg.lat) * t,
      lng: seg.lng + (next.lng - seg.lng) * t,
    };
    total += distanceMeters(seg, partial);
  }
  return total;
}
