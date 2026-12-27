// Two procedural yogis in white: a brother (kurta) and a sister (sari). They walk, fly as a farishta, and sit.
import * as THREE from 'three';

const V2 = (a) => a.map((p) => new THREE.Vector2(p[0], p[1]));
const lathe = (pts, s = 22) => new THREE.LatheGeometry(V2(pts), s);

export class Yogi {
  constructor(kind, glow) {
    this.kind = kind; const F = kind === 'sister'; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    this.t = Math.random() * 9; this.sit = 0; this.fly = 0; this.speed = 0;
    const cloth = this.cloth = new THREE.MeshStandardMaterial({ color: '#fbfaf5', roughness: 0.85, emissive: '#fff2d8', emissiveIntensity: 0.06, side: THREE.DoubleSide });
    const skin = new THREE.MeshStandardMaterial({ color: F ? '#c68d63' : '#b87f56', roughness: 0.62, emissive: '#7a4426', emissiveIntensity: 0.32 }), hair = new THREE.MeshStandardMaterial({ color: '#1d1512', roughness: 0.55 });
    const gold = new THREE.MeshStandardMaterial({ color: '#e8b140', roughness: 0.35, metalness: 0.5 }), eyeW = new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.3 }), dark = new THREE.MeshStandardMaterial({ color: '#23130c', roughness: 0.3 }), lip = new THREE.MeshStandardMaterial({ color: F ? '#a34b42' : '#96574a', roughness: 0.5 });
    const M = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    const G = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

    const hips = this.hips = G(this.body, 0, 0.92, 0), chest = this.chest = G(hips, 0, 0.1, 0);
    // torso
    const w = F ? 0.88 : 1;
    const torso = M(lathe([[0.001, -0.14], [0.165 * w, -0.14], [0.158 * w, 0.02], [0.172 * w, 0.2], [0.196 * w, 0.31], [0.205 * w, 0.37], [0.185 * w, 0.425], [0.12, 0.468], [0.055, 0.5]], 30), cloth, chest); torso.scale.z = 0.7;
    // standing clothes
    this.stand = G(hips, 0, 0, 0);
    if (F) { const g = lathe([[0.15, 0.06], [0.175, -0.06], [0.195, -0.25], [0.21, -0.5], [0.235, -0.78], [0.255, -0.88]], 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.045 * Math.sin(a * 13) * THREE.MathUtils.clamp(-y, 0, 1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.86); } g.computeVertexNormals(); this.skirt = M(g, cloth, this.stand); } else { const g = lathe([[0.168, 0.08], [0.178, -0.06], [0.192, -0.22], [0.21, -0.42], [0.212, -0.44]], 24); this.skirt = M(g, cloth, this.stand); this.skirt.scale.z = 0.74; }
    // legs
    const leg = (s) => { const up = G(this.stand, s * 0.085, -0.04, 0); M(new THREE.CapsuleGeometry(0.075, 0.32, 4, 10), cloth, up, 0, -0.2, 0); const lo = G(up, 0, -0.42, 0); M(lathe([[0.06, 0.04], [0.068, -0.12], [0.075, -0.34], [0.07, -0.36]], 12), cloth, lo); const foot = M(new THREE.SphereGeometry(0.06, 10, 8), skin, lo, 0, -0.4, 0.045); foot.scale.set(0.8, 0.55, 1.7); return { up, lo }; };
    this.legL = leg(-1); this.legR = leg(1);
    // seated lap: crossed legs under cloth
    this.lap = G(hips, 0, 0, 0); const lapG = new THREE.SphereGeometry(0.3, 28, 14), lp = lapG.attributes.position; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i), y = lp.getY(i), k = 1 + 0.42 * Math.pow(Math.abs(x) / 0.3, 1.6) * (z > -0.1 ? 1 : 0.3); lp.setXYZ(i, x * k * 1.05, y * 0.34 * (1 + 0.25 * Math.abs(x) / 0.3), z * 1.02 + 0.13); } lapG.computeVertexNormals(); M(lapG, cloth, this.lap, 0, -0.04, 0);
    for (const s of [-1, 1]) { const sh = M(new THREE.CapsuleGeometry(0.066, 0.3, 4, 10), cloth, this.lap, s * 0.12, -0.01, 0.36); sh.rotation.z = Math.PI / 2 + s * 0.16; sh.rotation.y = s * 0.28; const ft = M(new THREE.SphereGeometry(0.055, 10, 8), skin, this.lap, s * -0.13, -0.015, 0.41); ft.scale.set(1.6, 0.6, 0.85); }
    // arms
    const arm = (s) => { const sh = G(chest, s * 0.178 * (F ? 0.88 : 1), 0.375, 0), q = F ? 0.86 : 1; M(lathe([[0.001, 0.062], [0.035 * q, 0.054], [0.06 * q, 0.028], [0.068 * q, -0.01], [0.064 * q, -0.1], [0.055 * q, -0.22], [0.054 * q, -0.29], [0.03 * q, -0.32], [0.001, -0.325]], 16), cloth, sh); const el = G(sh, 0, -0.27, 0); M(F ? new THREE.CapsuleGeometry(0.034, 0.18, 4, 12) : lathe([[0.001, 0.05], [0.04, 0.035], [0.052, 0], [0.05, -0.12], [0.052, -0.225], [0.03, -0.228]], 14), F ? skin : cloth, el, 0, F ? -0.11 : 0, 0); const h = M(new THREE.SphereGeometry(0.042, 10, 8), skin, el, 0, -0.27, 0.005); h.scale.set(0.8, 1.25, 0.6); return { sh, el }; };
    this.armL = arm(-1); this.armR = arm(1);
    // head
    const neck = G(chest, 0, 0.5, 0); this.neck = neck; M(new THREE.CylinderGeometry(0.047, 0.054, 0.11, 10), skin, neck, 0, 0.02, 0);
    const head = this.head = G(neck, 0, 0.175, 0.01); const hg = new THREE.SphereGeometry(0.115, 26, 22), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i) / 0.115, k = y < 0 ? 1 + y * 0.2 : 1; hp.setXYZ(i, hp.getX(i) * 0.9 * k, hp.getY(i) * 1.2, hp.getZ(i) * (y < 0 ? 1 + y * 0.06 : 1)); } hg.computeVertexNormals(); M(hg, skin, head);
    const nose = M(new THREE.ConeGeometry(0.014, 0.042, 8), skin, head, 0, -0.012, 0.115); nose.rotation.x = -0.25;
    for (const s of [-1, 1]) { const e = M(new THREE.SphereGeometry(0.0185, 12, 10), eyeW, head, s * 0.04, 0.018, 0.098); e.scale.set(1.25, 0.72, 0.6); M(new THREE.SphereGeometry(0.0095, 10, 8), dark, head, s * 0.04, 0.017, 0.1085); const b = M(new THREE.CapsuleGeometry(0.0042, 0.03, 3, 6), hair, head, s * 0.041, 0.047, 0.104); b.rotation.z = Math.PI / 2 - s * 0.12; const ear = M(new THREE.SphereGeometry(0.022, 8, 8), skin, head, s * 0.103, 0, 0); ear.scale.set(0.5, 1.2, 0.8); if (F) M(new THREE.SphereGeometry(0.008, 8, 8), gold, head, s * 0.108, -0.032, 0.005); }
    const mouth = M(new THREE.TorusGeometry(0.024, 0.0046, 6, 14, Math.PI * 0.8), lip, head, 0, -0.045, 0.1); mouth.rotation.z = Math.PI + Math.PI * 0.1;
    const cap = new THREE.SphereGeometry(0.122, 26, 16, 0, Math.PI * 2, 0, Math.PI * (F ? 0.58 : 0.56)); const hc = M(cap, hair, head, 0, 0.018, -0.014); hc.scale.set(0.93, 1.13, 1.0); hc.rotation.x = -0.7;
    if (F) { const bun = M(new THREE.SphereGeometry(0.062, 14, 12), hair, head, 0, -0.005, -0.135); bun.scale.set(1.15, 1, 0.8); }
    // sari end over the shoulder and down the back; or stole-free kurta with badge
    if (F) { const n = 16, pos = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * Math.PI * 1.12 - 0.3; for (let k = 0; k <= 4; k++) { const u = k / 4 - 0.5; const y = t < 0.5 ? 0.05 + Math.sin(t * Math.PI) * 0.42 : 0.47 - (t - 0.5) * 1.55; const x = t < 0.5 ? 0.15 - t * 0.56 : -0.13 - 0.02 * Math.sin(k); const z = t < 0.5 ? 0.135 * Math.cos(t * Math.PI) + 0.015 : -0.135 - (t - 0.5) * 0.1 - 0.01 * Math.sin(k * 2.2); pos.push(x + u * 0.17, y + (t < 0.5 ? u * 0.12 : 0), z + (t < 0.5 ? 0.01 : 0)); } } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const q = i * 5 + k; idx.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.pallu = M(g, cloth, chest); }
    const badge = M(new THREE.SphereGeometry(0.017, 10, 8), new THREE.MeshStandardMaterial({ color: '#d8432b', emissive: '#ff6a3a', emissiveIntensity: 0.6 }), chest, 0.085, 0.29, 0.128); badge.scale.set(0.8, 1.1, 0.4);
    // the soul: a star at the centre of the forehead
    const sm = (hex, o) => new THREE.SpriteMaterial({ map: glow, color: hex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o });
    this.soul = new THREE.Sprite(sm('#fff3d0', 0.9)); this.soul.position.set(0, 0.062, 0.128); this.soul.scale.setScalar(0.09); head.add(this.soul);
    this.aura = new THREE.Sprite(sm('#ffe3a8', 0)); this.aura.position.set(0, 0.25, 0); this.aura.scale.setScalar(3); chest.add(this.aura);
    this.soulPower = 0;
  }

  headWorld(v) { return this.head.getWorldPosition(v); }

  update(dt, o) { // o: {speed, sitting, flying}
    this.t += dt; const k = (r) => 1 - Math.exp(-dt * r); this.speed += (o.speed - this.speed) * k(10); this.sit += ((o.sitting ? 1 : 0) - this.sit) * k(4.5); this.fly += ((o.flying ? 1 : 0) - this.fly) * k(5);
    const s = Math.min(1, this.speed / 6) * (1 - this.fly), run = Math.min(1, Math.max(0, (this.speed - 7) / 8)), F = this.kind === 'sister'; this.phase = (this.phase || 0) + dt * (4.6 + this.speed * 0.42) * (s > 0.02 ? 1 : 0);
    const c = Math.sin(this.phase), b = Math.cos(this.phase), sit = this.sit, up = 1 - sit, br = Math.sin(this.t * 1.5) * 0.012, amp = (F ? 0.42 : 0.62) * s * (1 + run * 0.35);
    const L = THREE.MathUtils.lerp;
    this.legL.up.rotation.x = -c * amp + this.fly * 0.25; this.legR.up.rotation.x = c * amp + this.fly * 0.45; this.legL.lo.rotation.x = Math.max(0, b) * amp * 1.35 + this.fly * 0.3; this.legR.lo.rotation.x = Math.max(0, -b) * amp * 1.35 + this.fly * 0.15;
    const a = L(0.7 * amp, 0, sit); const set = (A, sg, sw) => { A.sh.rotation.set(L(L(sw, -0.15 - this.fly * 0.5, this.fly), -0.36, sit), 0, L(sg * (0.09 + this.fly * 0.75), sg * 0.23, sit)); A.el.rotation.set(L(-0.18 - run * 0.9 * s, -0.95, sit), L(0, -sg * 0.35, sit), 0); }; set(this.armL, -1, c * a); set(this.armR, 1, -c * a);
    this.hips.position.y = L(0.92 + Math.abs(b) * 0.035 * s, 0.13, sit); this.stand.scale.setScalar(Math.max(0.001, up < 0.5 ? up * 2 * 0.999 : 1)); this.stand.visible = sit < 0.6; this.lap.scale.setScalar(Math.max(0.001, sit > 0.4 ? Math.min(1, (sit - 0.4) / 0.5) : 0.001)); this.lap.visible = sit > 0.4;
    this.chest.rotation.x = L(0.05 * s + run * 0.12 * s, 0, sit); this.chest.scale.set(1 + br * 0.4, 1 + br * 0.3, 1 + br); this.chest.rotation.y = c * 0.07 * s; this.neck.rotation.x = -this.chest.rotation.x * 0.6 - this.fly * 0.7;
    this.body.rotation.x = this.fly * Math.min(1, 0.35 + this.speed / 60) * 0.95; this.body.position.y = this.fly * (0.3 + Math.sin(this.t * 1.8) * 0.12);
    if (this.skirt) { this.skirt.rotation.x = -this.fly * 0.12 + c * 0.03 * s; if (F) this.skirt.scale.set(1 + amp * 0.12, 1, 1 + Math.abs(c) * amp * 0.55); }
    const sp = Math.max(this.soulPower, this.fly * 0.5), tw = 0.9 + 0.1 * Math.sin(this.t * 3); this.soul.scale.setScalar((0.085 + sp * 0.3) * tw); this.aura.material.opacity = (this.fly * 0.34 + this.soulPower * 0.3) * tw; this.aura.scale.setScalar(2.6 + sp); this.cloth.emissiveIntensity = 0.06 + this.fly * 0.32 + this.soulPower * 0.14;
  }
}
