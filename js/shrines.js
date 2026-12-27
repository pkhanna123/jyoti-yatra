// Procedural temples. Every shrine is an open sanctum so the Jyoti (the light) can be seen from outside.
// Front faces +z. Seats for meditation are at z = +9.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { PLACES, HOME, rng, lerp } from './geo.js';

const col = new THREE.Color();
function P(g, hex, x = 0, y = 0, z = 0, ry = 0) {
  if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); if (ry) g.rotateY(ry); g.translate(x, y, z);
  const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position; col.set(hex);
  for (let i = 0; i < n; i++) { const k = 0.93 + 0.07 * Math.sin(p.getX(i) * 3.1 + p.getY(i) * 5.7 + p.getZ(i) * 2.3); a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const box = (w, h, d, hex, x, y, z, ry) => P(new THREE.BoxGeometry(w, h, d), hex, x, y + h / 2, z, ry);
const cyl = (r0, r1, h, hex, x, y, z, s = 12) => P(new THREE.CylinderGeometry(r1, r0, h, s), hex, x, y + h / 2, z);
const lathe = (pts, hex, x, y, z, s = 20) => P(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), s), hex, x, y, z);

// Stepped "ratha" plan used by North Indian towers.
function ratha(r, h, hex, y, x = 0, z = 0) {
  const a = r, b = r * 0.82, c = r * 0.62, d = r * 0.4, q = [[a, d], [b, d], [b, c], [c, c], [c, b], [d, b], [d, a]]; const pts = [];
  for (let k = 0; k < 4; k++) for (const [u, v] of q) { const t = [[u, v], [-v, u], [-u, -v], [v, -u]][k]; pts.push(new THREE.Vector2(t[0], t[1])); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return P(g, hex, x, y, z);
}
const kalash = (s, hex, y, x = 0, z = 0) => lathe([[0, 0], [0.5 * s, 0.05 * s], [0.62 * s, 0.35 * s], [0.45 * s, 0.7 * s], [0.18 * s, 0.85 * s], [0.3 * s, 1.0 * s], [0.12 * s, 1.2 * s], [0, 1.7 * s]], hex, x, y, z, 12);
function amalaka(r, hex, y, x = 0, z = 0) { const g = new THREE.CylinderGeometry(r, r, r * 0.42, 32, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const an = Math.atan2(p.getZ(i), p.getX(i)), mid = Math.abs(p.getY(i)) < 0.01 ? 1 : 0.8, k = mid * (0.94 + 0.08 * Math.cos(an * 16)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return P(g, hex, x, y + r * 0.21, z); }
function shikhara(out, r, h, hex, y, x = 0, z = 0, gold = '#e9b64a', layers = 15) {
  const dark = new THREE.Color(hex).multiplyScalar(0.72).getStyle(); const lh = h / layers;
  for (let i = 0; i < layers; i++) { const t = i / layers, k = Math.pow(1 - t, 0.55) * 0.72 + 0.28 * (1 - t * 0.35); out.push(ratha(r * k, lh * 0.7, hex, y + i * lh, x, z)); out.push(ratha(r * k * 0.93, lh * 0.32, dark, y + i * lh + lh * 0.69, x, z)); }
  out.push(cyl(r * 0.36, r * 0.3, h * 0.05, dark, x, y + h, z), amalaka(r * 0.52, hex, y + h * 1.04, x, z), kalash(r * 0.34, gold, y + h * 1.04 + r * 0.22, x, z));
}
function pavilion(out, r, h, hex, y, opt = {}) { // open sanctum with four corner piers
  const w = r * 0.8, d = new THREE.Color(hex).multiplyScalar(0.8).getStyle();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { out.push(ratha(0.85, h, hex, y, sx * w, sz * w), ratha(1.05, 0.35, d, y, sx * w, sz * w), ratha(1.12, 0.4, d, y + h - 0.4, sx * w, sz * w)); }
  for (const a of [0, 1, 2, 3]) { const g = new THREE.TorusGeometry(w * 0.72, 0.3, 6, 14, Math.PI); g.scale(1, 0.85, 1); g.translate(0, h - w * 0.62 - 0.35, w); g.rotateY((a * Math.PI) / 2); out.push(P(g, d, 0, y, 0)); }
  out.push(ratha(r * 1.12, 0.5, opt.trim || d, y + h), ratha(r * 1.02, 0.5, hex, y + h + 0.5));
}
function platform(out, hex, trim) {
  out.push(cyl(14.6, 14.4, 0.5, trim, 0, -0.35, 0, 48), cyl(13.2, 13, 0.42, hex, 0, 0.15, 0, 48), ratha(7.2, 0.55, trim, 0.57), ratha(6.6, 0.4, hex, 1.12));
  for (let i = 0; i < 3; i++) out.push(box(4.2, 0.32, 0.8, trim, 0, 0.57 + 0.3 * (2 - i) - 0.05, 7.1 + i * 0.72));
}
function flag(out, x, y, z, h) { out.push(cyl(0.06, 0.05, h, '#8a5a2c', x, y, z, 6)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1.3, 0, 2.1, 0.65, 0.2], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); out.push(P(g, '#f07f1b', x, y + h - 1.4, z)); }

const STYLES = {
  nagara(o, hex, id) {
    platform(o, '#d9c5a3', '#b99a72'); pavilion(o, 4.2, 5, hex, 1.5); shikhara(o, 4.3, 11.5, hex, 7.5);
    for (const [x, z] of [[-3.6, 0], [3.6, 0], [0, 3.6], [0, -3.6]]) shikhara(o, 1.5, 4.6, hex, 7.4, x, z, '#e9b64a', 8);
    flag(o, 0.9, 19.5, 0, 4.4);
    if (id === 'somnath') for (const s of [-1, 1]) { pavilionSmall(o, hex, s * 9.4, -1); }
  },
  gold(o) { platform(o, '#e6d3b0', '#c08a5a'); pavilion(o, 4.2, 5, '#c98a5c', 1.5, { trim: '#e5ab3a' }); shikhara(o, 4.3, 11.5, '#efb63c', 7.5, 0, 0, '#ffdf80'); for (const [x, z] of [[-3.6, 0], [3.6, 0], [0, 3.6], [0, -3.6]]) shikhara(o, 1.5, 4.8, '#f2c050', 7.4, x, z, '#ffe08a', 8); flag(o, 0.9, 19.5, 0, 4.4); o.push(lathe([[2.2, 0], [2.3, 0.8], [1.8, 1.9], [0.8, 2.7], [0, 3]], '#efb63c', -9.2, 4.6, -2), ratha(2.3, 0.4, '#c98a5c', 4.3, -9.2, -2)); for (const a of [-1, 1]) for (const b of [-1, 1]) o.push(cyl(0.25, 0.22, 4, '#c98a5c', -9.2 + a * 1.6, 0.4, -2 + b * 1.6, 8)); },
  island(o) { STYLES.nagara(o, '#efe4d0', 'omkareshwar'); for (let i = 0; i < 7; i++) o.push(box(6 + i * 0.6, 0.35, 1, '#cbb592', 0, -0.1 - i * 0.42, 14.6 + i * 0.8)); },
  forest(o) { STYLES.nagara(o, '#7d7a70', 'bhimashankar'); },
  himalaya(o) {
    platform(o, '#9b9a97', '#7c7b79'); pavilion(o, 4.3, 5.2, '#8d8c89', 1.5); const g = '#92918d', d = '#74736f';
    for (let i = 0; i < 9; i++) o.push(ratha(4.2 - i * 0.17, 0.72, i % 2 ? g : d, 7.7 + i * 0.74));
    o.push(box(5, 1.5, 5, '#6b4a30', 0, 14.4, 0)); for (let i = -2; i <= 2; i++) for (const z of [-2.55, 2.55]) o.push(box(0.35, 1.3, 0.2, '#e5b04a', i * 1.05, 14.5, z));
    o.push(P(new THREE.ConeGeometry(4.4, 2.6, 4), '#54565c', 0, 17.2, 0, Math.PI / 4), kalash(0.85, '#f0bb49', 18.3)); flag(o, 5, 1.5, -5, 9);
    for (const s of [-1, 1]) { o.push(box(0.9, 1.4, 1.6, d, s * 3.6, 0.6, 9)); }
  },
  stone(o) {
    platform(o, '#8c8b7d', '#6f6e62'); const g = '#85837a'; pavilion(o, 4, 4.6, g, 1.5); shikhara(o, 4, 9.5, g, 7.1, 0, 0, '#b8b09a', 13);
    const R = rng(3); for (let i = 0; i < 9; i++) { const a = -0.5 + (i / 8) * (Math.PI + 1) + Math.PI, r = 10.4, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.98, s = 0.9 + R() * 0.5; if (z > 6) continue; o.push(ratha(1.3 * s, 1.7 * s, g, 0.5, x, z)); shikhara(o, 1.25 * s, 3.4 * s, g, 0.5 + 1.7 * s, x, z, '#a8a18e', 7); }
    o.push(P(new THREE.ConeGeometry(2.6, 1.6, 4), '#6b4a30', 0, 18.2, 0, Math.PI / 4)); flag(o, 5, 1.5, -5, 8);
  },
  badri(o) {
    platform(o, '#d8d2c6', '#a9a294'); pavilion(o, 4.3, 5, '#d8452f', 1.5, { trim: '#f3c13a' });
    const band = ['#f3c13a', '#2f7fb8', '#e8573b', '#ffffff', '#3aa074', '#f3c13a']; for (let i = 0; i < 6; i++) o.push(ratha(4.7 - i * 0.42, 0.95, band[i], 7.5 + i * 0.95));
    o.push(P(new THREE.ConeGeometry(3.4, 2.4, 4), '#e5a92f', 0, 14.4, 0, Math.PI / 4), kalash(0.95, '#ffd766', 15.4)); for (const s of [-1, 1]) { o.push(ratha(1.5, 5.6, '#e8a23b', 1.5, s * 5.6, 2.5), P(new THREE.ConeGeometry(1.9, 1.8, 4), '#c93f2b', s * 5.6, 8, 2.5, Math.PI / 4), kalash(0.4, '#ffd766', 8.8, s * 5.6, 2.5)); } flag(o, 5.4, 1.5, -5, 9);
  },
  dravida(o, hex) {
    platform(o, '#d6c3a0', '#b0946b'); pavilion(o, 4.4, 5, hex, 1.5);
    for (let t = 0; t < 6; t++) { const w = 9.4 - t * 1.28, y = 7.4 + t * 1.75; o.push(box(w, 1.05, w * 0.86, hex, 0, y, 0), box(w + 0.7, 0.28, w * 0.86 + 0.7, '#a87b4e', 0, y + 1.05, 0)); const n = 5; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = lerp(-w / 2 + 0.5, w / 2 - 0.5, i / (n - 1)); const mid = i === 2; o.push(box(mid ? 1.1 : 0.62, mid ? 0.55 : 0.36, 0.5, ['#c98a55', '#9fb3a0', '#c47a62'][(i + t) % 3], x, y + 1.3, s * w * 0.43), lathe([[mid ? 0.55 : 0.36, 0], [mid ? 0.5 : 0.32, 0.18], [0.12, 0.38], [0, 0.6]], hex, x, y + (mid ? 1.85 : 1.66), s * w * 0.43, 8)); } }
    const g = new THREE.CapsuleGeometry(1.0, 2.2, 5, 12); g.rotateZ(Math.PI / 2); o.push(P(g, '#c98548', 0, 18.4, 0)); for (let i = -1; i <= 1; i++) o.push(kalash(0.42, '#f0bb49', 19.2, i * 1.2)); flag(o, 5.4, 1.5, -5, 9);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { o.push(ratha(0.5, 4, hex, 0.5, s * 10.4, 5 - i * 3.4), box(1.8, 0.5, 3.6, '#a87b4e', s * 10.4, 4.5, 5 - i * 3.4)); }
  },
  pagoda(o) {
    platform(o, '#b5805a', '#8f5c40'); const w = '#6e4028'; for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.push(ratha(0.65, 5, w, 1.5, sx * 3.5, sz * 3.5)); o.push(box(8.2, 0.5, 8.2, '#c79a3f', 0, 6.4, 0));
    const roof = (r, h, y) => { const g = new THREE.CylinderGeometry(r * 0.42, r, h, 4, 4, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; p.setY(i, p.getY(i) - Math.sin(t * Math.PI) * h * 0.13); } g.computeVertexNormals(); o.push(P(g, '#e3ab39', 0, y + h / 2, 0, Math.PI / 4)); };
    roof(8.4, 3.2, 6.9); o.push(box(4.7, 2.2, 4.7, w, 0, 9.9, 0)); roof(5.4, 3, 11.8); o.push(cyl(1.3, 0.9, 0.8, '#c79a3f', 0, 14.7, 0), kalash(1.25, '#ffd766', 15.3)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 2; i++) { const g = new THREE.BoxGeometry(0.2, 3, 0.2); g.rotateX(sz * 0.7); g.translate(sx * (1.5 + i * 2), 6.2, sz * 4.6); o.push(P(g, '#a3372a')); } flag(o, 6, 1.2, -5, 8);
  },
  cave(o) {
    platform(o, '#aeb6bd', '#8b949c'); const g = new THREE.SphereGeometry(12.5, 34, 22, 0, Math.PI * 2, 0, Math.PI * 0.56), idx = [], p = g.attributes.position, src = g.index.array;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.12 * Math.sin(x * 0.9 + z * 0.5) + 0.1 * Math.sin(y * 1.1 + x * 0.6) + 0.07 * Math.sin(z * 1.9 + y * 2.1); p.setXYZ(i, x * n * 1.08, y * n * 1.25, z * n * 0.95 - 3); }
    for (let i = 0; i < src.length; i += 3) { const cx = (p.getX(src[i]) + p.getX(src[i + 1]) + p.getX(src[i + 2])) / 3, cy = (p.getY(src[i]) + p.getY(src[i + 1]) + p.getY(src[i + 2])) / 3, cz = (p.getZ(src[i]) + p.getZ(src[i + 1]) + p.getZ(src[i + 2])) / 3; if (cz > 1 && (cx / 7.4) ** 2 + (cy / 10) ** 2 < 1) continue; idx.push(src[i], src[i + 1], src[i + 2]); }
    g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); o.push(P(f, '#8f98a3', 0, 0, 0)); const R = rng(9);
    for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 4.6 + R() * 5, x = Math.cos(a) * r, z = Math.sin(a) * r - 3; if (z > 3) continue; const h = 0.8 + R() * 2.6; o.push(P(new THREE.ConeGeometry(0.35 + R() * 0.3, h, 6), '#dceefa', x, 0.5 + h / 2, z)); }
  },
};
function pavilionSmall(o, hex, x, z) { for (const a of [-1, 1]) for (const b of [-1, 1]) o.push(cyl(0.24, 0.2, 3, hex, x + a * 1.2, 0.5, z + b * 1.2, 8)); o.push(ratha(1.8, 0.35, hex, 3.5, x, z)); shikhara(o, 1.5, 2.4, hex, 3.85, x, z, '#e9b64a', 6); }

const STONE = { somnath: '#dcae72', mahakal: '#c98f66', grishneshwar: '#b0604a', rameshwar: '#d8bd8c', trimbakeshwar: '#6f675c', mallikarjun: '#cbb08a', baidyanath: '#efe6d6', babulnath: '#f2ece1', nageshwar: '#c9966a', matangeshwar: '#cfa36c' };

export function glowTexture() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,250,235,.85)'); r.addColorStop(0.35, 'rgba(255,214,140,.28)'); r.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function raysTexture() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); const R = rng(12); for (let i = 0; i < 46; i++) { g.save(); g.rotate((i / 46) * 6.283 + R() * 0.1); const l = 70 + R() * 56, w = 1 + R() * 3.4, k = g.createLinearGradient(0, 0, l, 0); k.addColorStop(0, 'rgba(255,240,210,.5)'); k.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = k; g.beginPath(); g.moveTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill(); g.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export class Shrines {
  constructor(scene, quality) {
    this.scene = scene; this.list = []; this.time = 0; this.glow = glowTexture(); this.rays = raysTexture();
    this.stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide });
    this.beamMat = (hex) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(hex) }, a: { value: 0.4 }, t: { value: 0 } }, vertexShader: 'varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 vU;varying vec3 vN,vV;uniform vec3 c;uniform float a,t;void main(){float e=pow(clamp(abs(dot(vN,vV)),0.,1.),2.2);float f=pow(clamp(1.-vU.y,0.,1.),1.6)*smoothstep(0.,.03,vU.y);float s=.85+.15*sin(vU.y*50.-t*2.);gl_FragColor=vec4(c*1.6,e*f*s*a);}' });
    // One shared light follows the nearest shrine, so the number of lights never changes while playing.
    this.light = new THREE.PointLight('#fff', 0, 34, 1.6); scene.add(this.light);
    PLACES.forEach((p) => this.#build(p, quality)); this.#home(quality);
  }

  #jyoti(group, y, s, hex, ice) {
    const j = new THREE.Group(); j.position.y = y; group.add(j);
    const base = mergeGeometries([lathe([[0, 0], [1.7, 0], [1.75, 0.25], [1.35, 0.45], [1.45, 0.62], [1.05, 0.75], [0, 0.75]], '#6d5c50', 0, 0, 0, 24), P((() => { const g = new THREE.BoxGeometry(0.7, 0.3, 1.5); return g; })(), '#6d5c50', 0, 0.55, 1.7)]);
    const b = new THREE.Mesh(base, this.stone); b.castShadow = true; j.add(b);
    const mat = new THREE.MeshStandardMaterial({ color: ice ? '#dff2ff' : '#3a2e2a', emissive: new THREE.Color(hex), emissiveIntensity: 0.16, roughness: 0.25, transparent: ice, opacity: ice ? 0.86 : 1 });
    const g = new THREE.SphereGeometry(0.78, 28, 24); g.scale(1, 1.62, 1); const l = new THREE.Mesh(g, mat); l.position.y = 1.62; j.add(l);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: hex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 })); core.position.y = 1.85; core.scale.setScalar(3.4 * s); core.position.z = 0.4; j.add(core);
    const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.rays, color: hex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); rays.position.set(0, 1.85, 0.2); rays.scale.setScalar(9 * s); j.add(rays);
    return { mat, core, rays, s };
  }

  #seat(group, x, z, hex = '#c0392b') { const g = mergeGeometries([P(new THREE.CylinderGeometry(0.95, 1, 0.14, 24), hex, x, 0, z), P(new THREE.CylinderGeometry(0.72, 0.72, 0.17, 24), '#f3d9a0', x, 0.02, z)]); const m = new THREE.Mesh(g, this.stone); m.receiveShadow = true; group.add(m); return m; }

  #build(p, q) {
    const a = p.act, g = new THREE.Group(); g.position.set(p.x, p.y, p.z); this.scene.add(g);
    const parts = []; STYLES[a.style](parts, STONE[a.id] || '#d9b98a', a.id);
    const lamps = []; for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2 + Math.PI / 8, x = Math.cos(an) * 12.1, z = Math.sin(an) * 12.1; parts.push(cyl(0.32, 0.2, 1.1, '#a78354', x, 0.55, z, 8), lathe([[0, 0], [0.42, 0.12], [0.5, 0.3], [0.4, 0.3], [0, 0.18]], '#b5803c', x, 1.65, z, 12)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: '#ffb84d', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.position.set(x, 2.15, z); s.scale.setScalar(1.5); g.add(s); lamps.push(s); }
    const mesh = new THREE.Mesh(mergeGeometries(parts), this.stone); mesh.castShadow = q.shadow > 0; mesh.receiveShadow = true; g.add(mesh);
    const j = this.#jyoti(g, 1.5, 1, a.color, a.style === 'cave');
    this.#seat(g, -1.25, 10.2); this.#seat(g, 1.25, 10.2, '#c8762b');
    g.children.slice(-2).forEach((m) => { m.position.y = 0.57; });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.3, 190, 20, 1, true), this.beamMat(a.color)); beam.position.y = 95 + 4; beam.renderOrder = 3; g.add(beam);
    this.list.push({ p, g, j, beam, lamps, lit: 0, target: 0, focus: 0, mesh });
  }

  #home(q) {
    const g = new THREE.Group(); g.position.set(HOME.x, HOME.y, HOME.z); this.scene.add(g); const o = [], win = [], W = '#f6f1e6', T = '#d8c9ab', RD = '#b5503a';
    o.push(cyl(31, 30.6, 0.5, T, 0, -0.35, 0, 64), cyl(29.6, 29.5, 0.2, '#efe6d2', 0, 0.12, 0, 64));
    // Inlaid court: three rings for the 3 + 6 + 9 lamps, and a lotus at the centre
    const flat = (g, hex, y) => { g.rotateX(-Math.PI / 2); o.push(P(g, hex, 0, y, 0)); };
    for (const [r, w, c] of [[13, 0.35, '#c9a56c'], [19.5, 0.35, '#c9a56c'], [26, 0.35, '#c9a56c'], [28.9, 0.5, '#b8694e']]) flat(new THREE.RingGeometry(r - w, r + w, 96), c, 0.345);
    for (const [n, a, b, wd, c, y] of [[16, 4.2, 9.6, 1.25, '#e2b8a0', 0.34], [16, 3.2, 7.6, 1.05, '#d98f78', 0.355], [8, 0.6, 4.6, 1.1, '#f3d9a0', 0.37]]) for (let i = 0; i < n; i++) { const s = new THREE.Shape(); s.moveTo(a, 0); s.quadraticCurveTo((a + b) / 2, wd * 1.5, b, 0); s.quadraticCurveTo((a + b) / 2, -wd * 1.5, a, 0); const g = new THREE.ShapeGeometry(s, 8); g.rotateZ(((i + (y === 0.355 ? 0.5 : 0)) / n) * Math.PI * 2); flat(g, c, y); }
    // Tower of Peace
    o.push(ratha(4, 0.5, T, 0.3, 0, -9), ratha(3.2, 0.5, W, 0.8, 0, -9), box(1.9, 8.4, 1.9, W, 0, 1.3, -9), box(2.4, 0.4, 2.4, T, 0, 9.7, -9), box(2.1, 0.9, 2.1, W, 0, 10.1, -9)); o.push(P(new THREE.ConeGeometry(1.5, 1.4, 4), W, 0, 11.7, -9, Math.PI / 4));
    // Universal peace hall with arches and dome
    o.push(box(24, 0.6, 9, T, 0, 0.3, -22), box(22, 6.4, 7, W, 0, 0.9, -22.5), box(23.4, 0.6, 8.6, T, 0, 7.3, -22.2), lathe([[4.4, 0], [4.5, 0.7], [3.9, 2.4], [2.3, 3.8], [0.6, 4.5], [0, 4.7]], W, 0, 7.9, -22.5, 28), kalash(0.7, '#f0bb49', 12.5, 0, -22.5));
    for (let i = -4; i <= 4; i++) { o.push(cyl(0.34, 0.3, 6.2, W, i * 2.6, 0.9, -18.3, 12)); if (i < 4) { const t = new THREE.TorusGeometry(1.02, 0.18, 6, 12, Math.PI); o.push(P(t, T, i * 2.6 + 1.3, 5.6, -18.3)); } win.push(box(1.5, 3.4, 0.1, '#ffffff', i * 2.45, 1.6, -18.95)); }
    for (const s of [-1, 1]) o.push(ratha(1.6, 9, W, 0.5, s * 12.6, -21), lathe([[1.7, 0], [1.75, 0.3], [1.2, 1.3], [0, 1.9]], RD, s * 12.6, 9.5, -21, 16));
    // Baba's hut
    o.push(box(5, 0.4, 4.4, T, -19, 0.3, -7), box(4.4, 2.9, 3.8, W, -19, 0.7, -7), box(1, 2.1, 0.12, '#7a4a2a', -19, 0.7, -5.06)); { const r = new THREE.CylinderGeometry(3.4, 3.4, 5.4, 3, 1); r.rotateX(Math.PI / 2); r.rotateZ(Math.PI); r.scale(1, 0.5, 1); o.push(P(r, RD, -19, 4.3, -7)); }
    // Learning court canopy
    o.push(cyl(6.2, 6, 0.35, T, 17, 0.25, -5, 40), cyl(5.6, 5.6, 0.12, W, 17, 0.6, -5, 40)); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; o.push(cyl(0.22, 0.18, 4.4, W, 17 + Math.cos(a) * 5, 0.6, -5 + Math.sin(a) * 5, 10)); } o.push(lathe([[5.7, 0], [5.6, 0.4], [4.2, 1.5], [1.9, 2.4], [0, 2.7]], W, 17, 5, -5, 32), kalash(0.6, '#f0bb49', 7.6, 17, -5));
    // Murli stand
    o.push(cyl(2.6, 2.5, 0.35, T, -15, 0.25, 7, 32), ratha(0.6, 1.2, W, 0.6, -15, 7)); { const b = new THREE.BoxGeometry(1.5, 0.12, 1.0); b.rotateX(0.45); o.push(P(b, RD, -15, 1.95, 7)); const l = new THREE.BoxGeometry(0.66, 0.1, 0.85); l.rotateX(0.45); o.push(P(l.clone(), '#fffaf0', -15.35, 2.05, 7.02), P(l, '#fffaf0', -14.65, 2.05, 7.02)); }
    // 18 lamps: 3 + 6 + 9
    this.homeLamps = []; let n = 0; for (const [cnt, r] of [[3, 13], [6, 19.5], [9, 26]]) for (let i = 0; i < cnt; i++) { const a = Math.PI / 2 + ((i - (cnt - 1) / 2) / Math.max(1, cnt - 1)) * Math.PI * 0.62, x = Math.cos(a) * r, z = Math.sin(a) * r; o.push(ratha(0.42, 0.18, T, 0.3, x, z), cyl(0.24, 0.17, 0.75, W, x, 0.45, z, 10), lathe([[0, 0], [0.2, 0.04], [0.34, 0.2], [0.28, 0.2], [0, 0.1]], '#c9963f', x, 1.18, z, 14)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.1 })); s.position.set(x, 1.6, z); s.scale.setScalar(1.2); g.add(s); this.homeLamps.push({ s, n: n++ }); }
    const mesh = new THREE.Mesh(mergeGeometries(o), this.stone); mesh.castShadow = q.shadow > 0; mesh.receiveShadow = true; g.add(mesh);
    win.push(box(0.8, 0.9, 0.1, '#ffffff', -20.4, 1.7, -5.06), box(0.8, 0.9, 0.1, '#ffffff', -17.6, 1.7, -5.06)); this.win = new THREE.MeshStandardMaterial({ color: '#5f8fa3', emissive: '#ffb45e', emissiveIntensity: 1, roughness: 0.2 }); g.add(new THREE.Mesh(mergeGeometries(win), this.win));
    this.#seat(g, 17 - 1.2, -3.4); this.#seat(g, 17 + 1.2, -3.4, '#c8762b'); g.children.slice(-2).forEach((m) => { m.position.y = 0.76; });
    // The point of light in the learning court
    const star = new THREE.Group(); star.position.set(17, 3.5, -7.6); const oval = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.rays, color: '#ff7a3c', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); oval.scale.set(3.6, 4.6, 1); const pt = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: '#ffe9c9', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pt.scale.setScalar(1.6); star.add(oval, pt); g.add(star); this.star = star;
    this.home = { learn: new THREE.Vector3(HOME.x + 17, HOME.y + 0.76, HOME.z - 3.4), murli: new THREE.Vector3(HOME.x - 15, HOME.y + 0.3, HOME.z + 9), star: new THREE.Vector3(HOME.x + 17, HOME.y + 3.5, HOME.z - 7.6), g };
  }

  setLit(i, now) { const s = this.list[i]; s.target = 1; if (now) s.lit = 1; }
  update(dt, cam, next, night = 0) { // night: 0 at the start of the journey, 1 in the golden age
    this.win.emissiveIntensity = lerp(1.15, 0.05, night);
    this.time += dt; const t = this.time; let best = null, bd = 90;
    this.list.forEach((s, i) => {
      s.lit += (s.target - s.lit) * Math.min(1, dt * 0.7);
      const d = Math.hypot(cam.x - s.p.x, cam.z - s.p.z), near = d < 420, L = s.lit, f = Math.max(L, s.focus), pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + i);
      s.mesh.visible = near; s.beam.material.uniforms.t.value = t;
      s.beam.material.uniforms.a.value = (0.16 + L * 0.42 + (i === next ? 0.26 + pulse * 0.2 : 0)) * (d < 40 ? 0.35 + (d / 40) * 0.65 : 1);
      if (!near) return; if (d < bd) { bd = d; best = s; best.f = f; }
      s.j.mat.emissiveIntensity = 0.16 + f * 1.35 + pulse * 0.08; s.j.core.material.opacity = 0.35 + f * 0.5; s.j.core.scale.setScalar(3.2 + f * 2.4 + pulse * 0.3); s.j.rays.material.opacity = f * 0.7; s.j.rays.material.rotation = t * 0.05;
      s.lamps.forEach((l, k) => { l.material.opacity = L * (0.75 + 0.25 * Math.sin(t * 9 + k * 2)); });
    });
    if (best) { this.light.position.set(best.p.x, best.p.y + 4.6, best.p.z + 3.6); this.light.color.set(best.p.act.color); this.light.intensity = 26 * best.f + 7; }
    else { const h = Math.hypot(cam.x - HOME.x, cam.z - HOME.z) < 90 ? 1 : 0; this.light.position.set(HOME.x + 2, HOME.y + 7.5, HOME.z + 8); this.light.color.set('#ffb066'); this.light.intensity = h * lerp(170, 0, night) * 1; }
    this.homeLamps.forEach(({ s, n }) => { const on = this.list[n].target; s.material.opacity = on ? 0.85 + 0.15 * Math.sin(t * 6 + n) : 0.08; s.scale.setScalar(on ? 1.8 : 1); });
    this.star.children[0].material.rotation = t * 0.06; this.star.scale.setScalar(1 + 0.05 * Math.sin(t * 1.5));
  }
}
