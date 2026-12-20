// The fjord itself: a winding dark-water channel between snow mountains,
// with flattened pads where the villages, lighthouse and ice runway sit.

import { LIGHTHOUSE, RUNWAY, VILLAGES } from "./config.js";
import { clamp, lerp, smoothstep } from "./rng.js";

export function fjordCenter(z) {
  return 260 * Math.sin(z * 0.0011) + 60 * Math.sin(z * 0.00037 + 1.7);
}

function flattenPad(h, x, z, cx, cz, radius, target) {
  const d = Math.hypot(x - cx, z - cz);
  if (d >= radius) return h;
  const t = smoothstep(radius, radius * 0.45, d);
  return lerp(h, target, t);
}

export function terrainHeight(x, z) {
  const d = Math.abs(x - fjordCenter(z));
  const shore = smoothstep(240, 820, d);
  // Mountain walls rising away from the water, with craggy deterministic ridges.
  let h = -9 + shore * shore * 295;
  h += shore * 38 * Math.sin(x * 0.0085 + z * 0.0052);
  h += shore * 24 * Math.sin(x * 0.021 - z * 0.013 + 2.1);
  h += shore * 58 * Math.sin(z * 0.0016 + (x > fjordCenter(z) ? 0.9 : 2.4));
  // The far ends of the world close in so you cannot fly off the map forever.
  h += smoothstep(2300, 3200, Math.abs(z)) * 260;
  h += smoothstep(1750, 2600, Math.abs(x)) * 300;

  for (const v of VILLAGES) h = flattenPad(h, x, z, v.x, v.z, 210, v.y);
  h = flattenPad(h, x, z, LIGHTHOUSE.x, LIGHTHOUSE.z, 110, LIGHTHOUSE.y);
  // Frozen lake: a broad flat plain around the ice strip and its approach.
  const rx = (x - RUNWAY.x) / 300;
  const rz = (z - (RUNWAY.z - 180)) / 640;
  const rd = Math.hypot(rx, rz);
  if (rd < 1.9) h = lerp(h, RUNWAY.y, smoothstep(1.9, 0.85, rd));
  return h;
}

export const isWater = (h) => h < 1.5;

export function onRunway(x, z) {
  return (
    Math.abs(x - RUNWAY.x) <= RUNWAY.width / 2 + 6 &&
    Math.abs(z - RUNWAY.z) <= RUNWAY.length / 2 + 10
  );
}

// Colour of one terrain facet before distance fog. Returns [r, g, b].
export function groundColor(h, slope, variation) {
  if (isWater(h)) {
    // Fjord water: deep teal-blue, lighter where it catches the aurora.
    const glint = variation > 0.9 ? 20 : 0;
    return [12 + glint * 0.4, 54 + glint, 88 + glint];
  }
  if (h < 14) return [64, 78, 98];                    // rocky shore
  const snow = clamp((h - 26) / 130, 0, 1);           // snowline
  const rock = [66, 76, 102];
  const snowCol = [228, 240, 254];
  const shade = clamp(1 - slope * 0.30, 0.72, 1.08);
  const v = 0.92 + variation * 0.16;
  return [
    lerp(rock[0], snowCol[0], snow) * shade * v,
    lerp(rock[1], snowCol[1], snow) * shade * v,
    lerp(rock[2], snowCol[2], snow) * shade * v,
  ];
}

export function fogMix(color, distance) {
  const t = clamp(distance / 2100, 0, 0.82);
  const fog = [13, 24, 52];
  return [
    lerp(color[0], fog[0], t),
    lerp(color[1], fog[1], t),
    lerp(color[2], fog[2], t),
  ];
}

export const rgb = (c, alpha = 1) =>
  `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`;
