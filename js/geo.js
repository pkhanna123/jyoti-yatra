// Geography: turns latitude / longitude into game space and builds the height map.
// Only natural features are drawn (coast, mountains, rivers). There are no political borders.
import { ACTS, MADHUBAN } from './data.js';

export const SCALE = 46; // game units per degree
export const LON0 = 79, LAT0 = 22;
export const HALF_X = 640, HALF_Z = 768;
export const NX = 513, NZ = 615;
const CX = (2 * HALF_X) / (NX - 1), CZ = (2 * HALF_Z) / (NZ - 1);

export const toX = (lon) => (lon - LON0) * SCALE;
export const toZ = (lat) => -(lat - LAT0) * SCALE;
const toLon = (x) => x / SCALE + LON0;
const toLat = (z) => -z / SCALE + LAT0;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- noise ----------
const PERM = (() => { const r = rng(1936), p = new Float32Array(65536); for (let i = 0; i < 65536; i++) p[i] = r(); return p; })();
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const g = (a, b) => PERM[((a & 255) << 8) | (b & 255)];
  return lerp(lerp(g(xi, yi), g(xi + 1, yi), u), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, oct = 4) { let a = 0.5, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x, y); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; }
function ridged(x, y, oct = 4) { let a = 0.5, s = 0, n = 0; for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(vnoise(x, y) * 2 - 1); s += a * v * v; n += a; a *= 0.5; x = x * 2.1 + 5.3; y = y * 2.1 + 1.9; } return s / n; }

// ---------- features (lon, lat) ----------
const COAST = [[55, 25.3], [66.5, 25.0], [67.5, 23.9], [68.6, 23.3], [70.2, 22.95], [69.1, 22.55], [68.75, 22.2], [69.5, 21.6], [70.4, 20.72], [71.0, 20.65], [72.1, 21.1], [72.3, 21.9], [72.65, 22.2], [72.7, 21.2], [72.75, 20.2], [72.55, 19.0], [72.9, 17.8], [73.3, 16.3], [74.0, 14.8], [74.75, 13.0], [75.6, 11.5], [76.2, 9.8], [76.95, 8.4], [77.55, 8.0], [78.15, 8.7], [78.7, 9.1], [79.45, 9.15], [79.0, 9.75], [79.9, 10.3], [79.85, 11.8], [80.3, 13.2], [80.1, 15.0], [80.9, 15.8], [82.3, 16.7], [83.5, 17.8], [85.1, 19.4], [86.8, 20.5], [87.0, 21.4], [88.2, 21.7], [90.0, 21.9], [91.0, 22.5], [91.8, 22.3], [92.3, 20.8], [94, 18], [105, 16], [105, 48], [55, 48]];
const LANKA = [[79.85, 8.2], [80.2, 9.7], [81.2, 8.6], [81.8, 7.2], [80.6, 6.0], [79.95, 6.9]];
const HIMALAYA = [[66, 35.5], [72, 35.4], [75, 33.9], [77, 32.1], [79, 30.6], [81, 29.8], [84, 28.4], [88, 27.7], [92, 27.8], [98, 28.4]];
const GANGA = [[78.2, 30.0], [78.6, 28.4], [80.3, 26.5], [81.9, 25.4], [83.1, 25.0], [85.2, 25.6], [87.9, 24.8], [88.4, 23.0], [88.3, 21.5]];
const YAMUNA = [[77.6, 30.2], [77.2, 28.6], [78.0, 27.2], [80.2, 26.0], [81.9, 25.4]];
const NARMADA = [[81.7, 22.7], [79.9, 23.1], [77.9, 22.75], [76.7, 22.1], [74.6, 22.0], [73.0, 21.6], [72.5, 21.6]];
const GODAVARI = [[73.7, 19.6], [76.5, 19.2], [79.0, 18.8], [81.3, 17.4], [82.3, 16.4]];
const KRISHNA = [[74.0, 17.4], [76.5, 16.4], [78.7, 16.35], [80.0, 16.6], [81.0, 15.6]];
const RIVERS = [GANGA, YAMUNA, NARMADA, GODAVARI, KRISHNA].map((r) => r.map(([lo, la]) => [toX(lo), toZ(la)]));

const toW = (poly) => poly.map(([lo, la]) => [toX(lo), toZ(la)]);
const coastW = toW(COAST), lankaW = toW(LANKA);
function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz); }
function polySigned(px, pz, poly) {
  let inside = false, d = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > pz) !== (b[1] > pz) && px < ((b[0] - a[0]) * (pz - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    d = Math.min(d, segDist(px, pz, a, b));
  }
  return inside ? d : -d;
}
const lineDist = (px, pz, line) => { let d = 1e9; for (let i = 0; i < line.length - 1; i++) d = Math.min(d, segDist(px, pz, line[i], line[i + 1])); return d; };
function himLat(lon) { for (let i = 0; i < HIMALAYA.length - 1; i++) if (lon <= HIMALAYA[i + 1][0]) { const a = HIMALAYA[i], b = HIMALAYA[i + 1]; return lerp(a[1], b[1], clamp((lon - a[0]) / (b[0] - a[0]))); } return 28.4; }

// ---------- places ----------
export const PLACES = ACTS.map((a, i) => {
  const [la, lo] = a.ll, [dla, dlo] = a.nudge || [0, 0];
  return { act: a, i, x: toX(lo + dlo), z: toZ(la + dla), y: 0, r: 17 };
});
export const HOME = { x: toX(MADHUBAN.ll[1]), z: toZ(MADHUBAN.ll[0]), y: 0, r: 34 };

// ---------- height map ----------
export const H = new Float32Array(NX * NZ);
export const BIOME = new Uint8Array(NX * NZ * 4); // r grass, g snow, b sand, a coast distance

function rawHeight(x, z, out) {
  const lon = toLon(x), lat = toLat(z);
  const wx = x + (fbm(x * 0.02, z * 0.02, 3) - 0.5) * 26, wz = z + (fbm(x * 0.02 + 50, z * 0.02 + 50, 3) - 0.5) * 26;
  const d = Math.max(polySigned(wx, wz, coastW), polySigned(wx, wz, lankaW));
  const t = lat - himLat(lon);
  let h = d < 0 ? Math.max(-9, d * 0.22) : smooth(0, 26, d) * 2.6 + smooth(20, 160, d) * 4;
  const land = smooth(2, 34, d);
  h += land * (fbm(x * 0.012, z * 0.012, 4) - 0.35) * 11;
  // Himalaya: foothills, then high peaks
  const foot = smooth(-1.7, -0.2, t), high = smooth(-0.15, 1.7, t);
  const r = ridged(x * 0.011, z * 0.011, 5);
  h += foot * (12 + r * 26) + high * (22 + r * 120);
  // Western Ghats
  const gl = lat > 8.3 && lat < 21.3 ? smooth(8.3, 9.4, lat) * smooth(21.3, 20.2, lat) : 0;
  if (gl > 0 && lon < 79) { const west = d < 160 && lon < 78.4 ? Math.exp(-(((d - 44) / 20) ** 2)) : 0; h += gl * west * (8 + ridged(x * 0.02, z * 0.02, 4) * 26); }
  // Aravalli, Vindhya and Satpura, Nallamala
  const ar = segDist(x, z, [toX(72.4), toZ(24.2)], [toX(76.3), toZ(27.8)]); h += Math.exp(-((ar / 20) ** 2)) * (5 + ridged(x * 0.025, z * 0.025, 3) * 13);
  h += land * Math.exp(-(((lat - 22.75) / 0.8) ** 2)) * smooth(73.5, 75, lon) * smooth(85.5, 83, lon) * ridged(x * 0.022, z * 0.022, 3) * 11;
  h += Math.exp(-((Math.hypot(x - toX(78.9), z - toZ(15.7)) / 42) ** 2)) * ridged(x * 0.03, z * 0.03, 3) * 15;
  // Thar dunes
  const thar = smooth(73.6, 72, lon) * smooth(24.8, 25.8, lat) * smooth(30.5, 29, lat);
  if (thar > 0) h += thar * (Math.sin(x * 0.12 + fbm(x * 0.03, z * 0.03, 2) * 9) * 1.6 + 1);
  // Rivers
  if (d > 0) {
    let rd = 1e9; for (const line of RIVERS) rd = Math.min(rd, lineDist(wx, wz, line));
    if (rd < 34) h = lerp(-1.7, h, smooth(3.2, 26, rd));
    out.river = rd;
  } else out.river = 1e9;
  out.d = d; out.t = t; out.thar = thar; out.high = high; out.lat = lat; out.lon = lon;
  return h;
}

export function buildHeights() {
  const o = {};
  // Ground level of each sacred place first, so the land can settle around it.
  for (const p of PLACES) { const h = rawHeight(p.x, p.z, o); p.y = p.act.id === 'omkareshwar' ? 3.2 : clamp(h, 2.6, 62); }
  HOME.y = clamp(rawHeight(HOME.x, HOME.z, o), 9, 26);
  const flats = [...PLACES.map((p) => ({ ...p, isle: p.act.id === 'omkareshwar' })), HOME];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = -HALF_X + i * CX, z = -HALF_Z + j * CZ, k = j * NX + i;
    let h = rawHeight(x, z, o), sacred = 0;
    for (const f of flats) {
      const q = Math.hypot(x - f.x, z - f.z);
      if (q > f.r + 60) continue;
      if (f.isle) { if (q < 52) { h = q < f.r + 3 ? f.y : q < f.r + 20 ? lerp(f.y, -1.6, smooth(f.r + 3, f.r + 8, q)) + smooth(f.r + 13, f.r + 20, q) * 4 : lerp(2.4, h, smooth(f.r + 20, 52, q)); } } else h = lerp(f.y, h, smooth(f.r, f.r + 44, q));
      sacred = Math.max(sacred, 1 - smooth(f.r - 3, f.r + 4, q));
    }
    H[k] = h;
    const snow = smooth(44, 72, h + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 24) * smooth(-0.7, 0.2, o.t);
    const beach = 1 - smooth(1.0, 2.6, h);
    const sand = Math.max(beach, o.thar * 0.95);
    const lush = clamp(0.45 + smooth(77, 88, o.lon) * 0.35 + (o.lat < 21 ? (1 - smooth(20, 150, o.d)) * 0.5 : 0) + (1 - smooth(6, 40, o.river)) * 0.3 + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 0.8);
    BIOME[k * 4] = 255 * clamp(lush * (1 - snow) * (1 - sand) * (1 - sacred));
    BIOME[k * 4 + 1] = 255 * snow; BIOME[k * 4 + 2] = 255 * sand; BIOME[k * 4 + 3] = 255 * clamp(o.d / 200);
  }
}

export function heightAt(x, z) {
  const fx = clamp((x + HALF_X) / CX, 0, NX - 1.001), fz = clamp((z + HALF_Z) / CZ, 0, NZ - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  return lerp(lerp(H[k], H[k + 1], u), lerp(H[k + NX], H[k + NX + 1], u), v);
}
export function biomeAt(x, z) {
  const i = Math.round(clamp((x + HALF_X) / CX, 0, NX - 1)), j = Math.round(clamp((z + HALF_Z) / CZ, 0, NZ - 1)), k = (j * NX + i) * 4;
  return { grass: BIOME[k] / 255, snow: BIOME[k + 1] / 255, sand: BIOME[k + 2] / 255 };
}
