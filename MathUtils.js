/**
 * MathUtils.js
 * Reusable math helpers used across all modules.
 */

/** Clamp a value between min and max */
export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/** Normalize a heading to 0–360 */
export function normalizeHeading(hdg) {
  let h = hdg % 360;
  if (h < 0) h += 360;
  return h;
}

/** Linear interpolation */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Degrees to radians */
export function deg2rad(deg) {
  return deg * Math.PI / 180;
}

/** Radians to degrees */
export function rad2deg(rad) {
  return rad * 180 / Math.PI;
}

/** Knots to feet per minute (used for climb gradient estimates) */
export function kt2fpm(kt, pitchDeg) {
  return kt * 101.27 * Math.sin(deg2rad(pitchDeg));
}

/** Feet per minute to knots vertical component */
export function fpm2kt(fpm) {
  return fpm / 101.27;
}

/** Format heading as 3-digit string e.g. "027" */
export function fmtHdg(hdg) {
  return String(Math.round(normalizeHeading(hdg))).padStart(3, '0');
}

/** Format altitude with commas e.g. "10,000" */
export function fmtAlt(alt) {
  return Math.round(alt).toLocaleString();
}

/** Format signed V/S e.g. "+1200" or "-800" */
export function fmtVS(vs) {
  const rounded = Math.round(vs / 50) * 50;
  return (rounded >= 0 ? '+' : '') + rounded;
}

/**
 * Shortest angular difference from a to b (-180 to +180).
 * Positive = clockwise.
 */
export function angleDiff(a, b) {
  let diff = (b - a + 360) % 360;
  if (diff > 180) diff -= 360;
  return diff;
}