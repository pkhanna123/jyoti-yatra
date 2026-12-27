// Six kinds of inner challenge, three shrines each. Drawn on a 2D canvas over the world.
// Mouse, touch, or keyboard (arrow keys move the light, Space acts).
import { rng, clamp, lerp } from './geo.js';
import { T } from './i18n.js';

const TAU = Math.PI * 2;
export class Inner {
  constructor(canvas, sound) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.snd = sound; this.run = null; this.keys = {};
    this.p = { x: 0, y: 0, down: false, on: false, v: 0, touch: false };
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.addEventListener('pointerdown', (e) => { [this.p.x, this.p.y] = at(e); this.p.down = this.p.on = true; this.p.touch = e.pointerType === 'touch'; this.tap = [this.p.x, this.p.y]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { const [x, y] = at(e); this.p.v += Math.hypot(x - this.p.x, y - this.p.y); this.p.x = x; this.p.y = y; if (e.pointerType !== 'touch') this.p.on = true; });
    const up = () => { this.p.down = false; if (this.p.touch) this.p.on = false; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    addEventListener('keydown', (e) => { if (!this.run) return; if (/^Arrow/.test(e.code)) { this.keys[e.code] = 1; this.p.on = true; this.p.touch = false; e.preventDefault(); } if (e.code === 'Space') { if (!e.repeat) this.tap = [this.p.x, this.p.y]; this.p.down = true; e.preventDefault(); } if (/^Digit[1-3]$/.test(e.code) && this.run.pick) this.run.pick(+e.code[5] - 1); });
    addEventListener('keyup', (e) => { this.keys[e.code] = 0; if (e.code === 'Space') this.p.down = false; });
  }

  start(act, lang, done) {
    const d = act[lang], dpr = Math.min(2, devicePixelRatio || 1); const fit = () => { this.W = innerWidth; this.H = innerHeight; this.cv.width = this.W * dpr; this.cv.height = this.H * dpr; this.g.setTransform(dpr, 0, 0, dpr, 0, 0); }; fit(); this.fit = fit; addEventListener('resize', fit);
    this.act = act; this.d = d; this.lang = lang; this.t = 0; this.sparks = []; this.hint = ''; this.hintT = 0; this.R = rng(act.id.length * 97 + act.mins); this.p.x = this.W / 2; this.p.y = this.H * 0.8; this.p.on = false; this.tap = null; this.finished = 0; this.done = done;
    this.run = this[act.game](d); this.last = performance.now(); const loop = (n) => { if (!this.run) return; const dt = clamp((n - this.last) / 1000, 0, 0.05); this.last = n; this.frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  stop() { this.run = null; removeEventListener('resize', this.fit); this.g.clearRect(0, 0, this.W, this.H); }
  say(s, t = 1.8) { this.hint = s; this.hintT = t; }
  get U() { return Math.min(this.W, this.H * 0.95); }
  get cx() { return this.W / 2; } get cy() { return this.H * 0.52; }

  frame(dt) {
    const g = this.g, { W, H } = this, p = this.p; this.t += dt; const sp = 460 * dt; if (this.keys.ArrowLeft) p.x -= sp; if (this.keys.ArrowRight) p.x += sp; if (this.keys.ArrowUp) p.y -= sp; if (this.keys.ArrowDown) p.y += sp; p.x = clamp(p.x, 0, W); p.y = clamp(p.y, 0, H);
    p.speed = lerp(p.speed || 0, p.v / Math.max(dt, 0.001), 0.25); p.v = 0;
    g.clearRect(0, 0, W, H); const bg = g.createRadialGradient(this.cx, this.cy, 20, this.cx, this.cy, Math.max(W, H) * 0.7); bg.addColorStop(0, 'rgba(46,24,44,.72)'); bg.addColorStop(1, 'rgba(14,10,28,.93)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (!this.finished && this.run.step(dt)) { this.finished = 0.001; this.snd.bell(554); for (let i = 0; i < 90; i++) this.spark(this.cx, this.cy, 260, this.act.color); }
    this.run.draw(dt); this.tap = null;
    g.globalCompositeOperation = 'lighter'; this.sparks = this.sparks.filter((s) => (s.l -= dt) > 0); for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.985; s.vy *= 0.985; this.glow(s.x, s.y, 9 * s.l + 2, s.c, Math.min(1, s.l)); } g.globalCompositeOperation = 'source-over';
    this.hintT -= dt; if (this.hint && this.hintT > 0) this.text(this.hint, this.cx, H - Math.max(96, H * 0.13), 19, `rgba(255,240,214,${clamp(this.hintT * 2)})`);
    if (this.finished) { this.finished += dt; if (this.finished > 1.9) { const f = this.done; this.stop(); f(true); } }
  }
  spark(x, y, v, c) { const a = Math.random() * TAU, k = v * (0.2 + Math.random()); this.sparks.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, l: 0.7 + Math.random() * 1.1, c: c || '#ffd98a' }); }
  glow(x, y, r, c = '#ffe2a6', a = 1) { const g = this.g, q = g.createRadialGradient(x, y, 0, x, y, r); g.globalAlpha = a; q.addColorStop(0, '#fff'); q.addColorStop(0.22, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; }
  text(s, x, y, size = 17, c = '#fff3dc', w = 600) { const g = this.g; g.font = `${w} ${size}px Mukta, "Nirmala UI", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); return g.measureText(s).width; }
  bar(v) { const g = this.g, w = Math.min(320, this.W * 0.6), x = this.cx - w / 2, y = this.H - 42; g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(x, y, w, 7, 4); g.fill(); g.fillStyle = this.act.color; g.beginPath(); g.roundRect(x, y, Math.max(7, w * clamp(v)), 7, 4); g.fill(); }
  mylight() { const p = this.p; if (!p.on) return; this.g.globalCompositeOperation = 'lighter'; this.glow(p.x, p.y, 34, this.act.color, 0.9); this.g.globalCompositeOperation = 'source-over'; }

  // 1. Hold the light still until the knot melts.
  dissolve(d) {
    const R = this.R, core = this.act.core, items = d.words.map((w, i) => ({ w, a: (i / d.words.length) * TAU + R() * 0.4, r: core === 'diamond' ? 0.12 + R() * 0.12 : 0.27 + R() * 0.12, h: 0, dead: false, k: R() * 9 })); let clean = 0;
    const pos = (it) => { const u = this.U, sx = this.W > this.H ? 1.35 : 0.95; return [this.cx + Math.cos(it.a) * it.r * u * sx * (core === 'diamond' ? 1.15 : 1), this.cy + Math.sin(it.a) * it.r * u + Math.sin(this.t + it.k) * 4]; };
    return {
      step: (dt) => { let busy = false; for (const it of items) { if (it.dead) continue; const [x, y] = pos(it), near = this.p.on && Math.hypot(x - this.p.x, y - this.p.y) < 52; if (near) { busy = true; if (this.p.speed < 420) it.h += dt * 0.95; else this.say(T('in_steady')); } else it.h = Math.max(0, it.h - dt * 0.25); if (it.h >= 1) { it.dead = true; clean++; this.snd.chime(clean); for (let i = 0; i < 24; i++) this.spark(x, y, 150, this.act.color); } } return clean === items.length; },
      draw: () => {
        const g = this.g, u = this.U, k = clean / items.length, x = this.cx, y = this.cy;
        if (core === 'diamond') { const r = u * 0.34, pts = [[-0.62, -0.42], [0.62, -0.42], [1, -0.05], [0, 0.95], [-1, -0.05]]; g.save(); g.translate(x, y); g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] * r, q[1] * r)); g.closePath(); const q = g.createLinearGradient(-r, -r, r, r); q.addColorStop(0, `rgba(255,236,190,${0.16 + k * 0.6})`); q.addColorStop(0.5, `rgba(255,255,255,${0.1 + k * 0.75})`); q.addColorStop(1, `rgba(255,196,110,${0.14 + k * 0.6})`); g.fillStyle = q; g.fill(); g.strokeStyle = `rgba(255,232,180,${0.5 + k * 0.5})`; g.lineWidth = 1.6; g.stroke(); g.beginPath(); for (const [a, b] of [[4, 2], [0, 3], [1, 3]]) { g.moveTo(pts[a][0] * r, pts[a][1] * r); g.lineTo(pts[b][0] * r, pts[b][1] * r); } g.moveTo(-0.62 * r, -0.42 * r); g.lineTo(-0.3 * r, -0.05 * r); g.lineTo(0, -0.42 * r); g.lineTo(0.3 * r, -0.05 * r); g.lineTo(0.62 * r, -0.42 * r); g.stroke(); g.restore(); }
        if (core === 'body') this.figure(x, y + u * 0.02, u * 0.3, k);
        g.globalCompositeOperation = 'lighter'; this.glow(x, core === 'body' ? y - u * 0.135 : y, 40 + k * 90 + Math.sin(this.t * 2) * 5, this.act.color, 0.85); g.globalCompositeOperation = 'source-over';
        for (const it of items) { if (it.dead) continue; const [px, py] = pos(it), a = 1 - it.h; if (core !== 'diamond') { g.strokeStyle = `rgba(190,150,170,${0.5 * a})`; g.lineWidth = 2.2 * a + 0.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + px) / 2 + Math.sin(this.t * 1.3 + it.k) * 26, (y + py) / 2 + Math.cos(this.t + it.k) * 26, px, py); g.stroke(); } g.font = '600 16px Mukta, "Nirmala UI", sans-serif'; const w = g.measureText(it.w).width / 2 + 16; g.fillStyle = `rgba(${lerp(38, 255, it.h)},${lerp(22, 214, it.h)},${lerp(40, 140, it.h)},${0.92 * a + 0.05})`; g.strokeStyle = `rgba(214,170,150,${0.6 * a})`; g.lineWidth = 1; g.beginPath(); g.roundRect(px - w, py - 17, w * 2, 34, 17); g.fill(); g.stroke(); this.text(it.w, px, py + 1, 16, `rgba(255,238,220,${a})`); if (it.h > 0.02) { g.strokeStyle = this.act.color; g.lineWidth = 3; g.beginPath(); g.arc(px, py, w + 8, -Math.PI / 2, -Math.PI / 2 + TAU * it.h); g.stroke(); } }
        this.mylight(); this.bar(k);
      },
    };
  }
  figure(x, y, s, k) { const g = this.g; g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = `rgba(255,${200 + k * 40},${140 + k * 60},${0.16 + k * 0.5})`; g.beginPath(); g.ellipse(0, -0.46, 0.14, 0.17, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-0.08, -0.28); g.bezierCurveTo(-0.36, -0.24, -0.34, 0.0, -0.4, 0.2); g.bezierCurveTo(-0.75, 0.34, -0.62, 0.5, 0, 0.5); g.bezierCurveTo(0.62, 0.5, 0.75, 0.34, 0.4, 0.2); g.bezierCurveTo(0.34, 0, 0.36, -0.24, 0.08, -0.28); g.fill(); g.restore(); }

  // 2. Keep the point inside the moving circle. Slipping is fine; coming back is the exercise.
  focus(d) {
    let v = 0, out = 0, back = 0, was = true, started = false; const fl = []; let nf = 1.5, r = 90;
    const c = () => { const k = 0.5 + v * 0.4, u = this.U; return [this.cx + Math.sin(this.t * 0.5 * k + 1) * u * 0.2 * (this.W > this.H ? 1.5 : 0.9), this.cy + Math.sin(this.t * 0.73 * k) * u * 0.17]; };
    return {
      step: (dt) => { const [x, y] = c(); r = lerp(92, 50, v); const inn = this.p.on && Math.hypot(x - this.p.x, y - this.p.y) < r; if (inn) { started = true; if (!was) { back++; this.snd.chime(back); this.say(T('in_back')); } v += dt / 15; } else if (started) { out += dt; if (was) this.say(T('in_slip')); } was = inn || !started; nf -= dt; if (nf < 0) { nf = 1.9; const s = this.R() < 0.5 ? -1 : 1; fl.push({ w: d.words[(this.R() * d.words.length) | 0], x: s < 0 ? -80 : this.W + 80, y: this.H * (0.2 + this.R() * 0.6), v: -s * -1 * (60 + this.R() * 70) * (s < 0 ? 1 : 1), s }); } for (const f of fl) f.x += (f.s < 0 ? 1 : -1) * Math.abs(f.v) * dt; return v >= 1; },
      draw: () => {
        const g = this.g, [x, y] = c(); for (const f of fl) this.text(f.w, f.x, f.y, 18, 'rgba(214,176,196,.42)');
        if (this.act.core === 'tower') { const w = 5 + v * 6, h = this.H * 0.8 * v, q = g.createLinearGradient(0, this.H, 0, this.H - h); q.addColorStop(0, 'rgba(255,224,160,.05)'); q.addColorStop(1, 'rgba(255,236,196,.8)'); g.fillStyle = q; g.fillRect(this.cx - w / 2, this.H - h, w, h); }
        if (this.act.core === 'dome') { for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(230,238,255,${(0.1 + v * 0.35) * (1 - i * 0.2)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + r * 0.7, r * (1.35 + i * 0.16), r * (1.7 + i * 0.16), 0, Math.PI, TAU); g.stroke(); } }
        g.strokeStyle = was && started ? this.act.color : 'rgba(255,255,255,.5)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(x, y, r + 9, -Math.PI / 2, -Math.PI / 2 + TAU * v); g.stroke(); g.globalCompositeOperation = 'lighter'; this.glow(x, y, r * (0.7 + v * 0.6), this.act.color, 0.22 + v * 0.35); g.globalCompositeOperation = 'source-over'; this.mylight(); this.bar(v);
      },
    };
  }

  // 3. A river of thoughts. Touch the pure ones, let the rest pass.
  river(d) {
    const fl = []; let n = 0, got = 0, waste = 0; const need = 7;
    const spawn = () => { const good = this.R() < 0.46, l = good ? d.good : d.bad; const lane = (this.R() * 5) | 0; fl.push({ w: l[(this.R() * l.length) | 0], good, x: -110, y: this.H * (0.27 + lane * 0.115), v: 78 + this.R() * 46 + Math.min(40, this.W * 0.03), k: this.R() * 9, o: 1, st: 0 }); };
    return {
      step: (dt) => { n -= dt; if (n < 0) { spawn(); n = 1.15; } for (const f of fl) { f.x += f.v * dt * (f.st ? 0.3 : 1); if (f.st) f.o -= dt * 1.4; const y = f.y + Math.sin(this.t * 1.2 + f.k) * 9; if (this.tap && !f.st && Math.abs(this.tap[0] - f.x) < f.hw + 8 && Math.abs(this.tap[1] - y) < 26) { f.st = 1; if (f.good) { got++; this.snd.chime(got); for (let i = 0; i < 18; i++) this.spark(f.x, y, 120, this.act.color); } else { waste++; this.snd.low(); this.say(T('in_waste')); if (got > 0) got--; } this.tap = null; } } while (fl.length && (fl[0].x > this.W + 160 || fl[0].o <= 0)) fl.shift(); return got >= need; },
      draw: () => {
        const g = this.g; for (let i = 0; i < 7; i++) { g.strokeStyle = `rgba(150,200,235,${0.07 + i * 0.012})`; g.lineWidth = 2; g.beginPath(); const y = this.H * (0.22 + i * 0.095); for (let x = 0; x <= this.W; x += 24) g.lineTo(x, y + Math.sin(x * 0.012 - this.t * 1.6 + i) * 9); g.stroke(); }
        const k = got / need; g.globalCompositeOperation = 'lighter'; this.glow(this.cx, this.cy, 46 + k * 100, this.act.color, 0.5); g.globalCompositeOperation = 'source-over';
        for (const f of fl) { const y = f.y + Math.sin(this.t * 1.2 + f.k) * 9; g.font = '600 17px Mukta, "Nirmala UI", sans-serif'; f.hw = g.measureText(f.w).width / 2 + 17; g.globalAlpha = clamp(f.o); g.fillStyle = f.st ? (f.good ? '#ffd98a' : '#5b2434') : 'rgba(250,240,226,.93)'; g.beginPath(); g.roundRect(f.x - f.hw, y - 19, f.hw * 2, 38, 19); g.fill(); this.text(f.w, f.x, y + 1, 17, f.st && !f.good ? '#ffd8d8' : '#3a1a24'); g.globalAlpha = 1; } this.bar(k);
      },
    };
  }

  // 4. Every old trait has a virtue that heals it.
  transform(d) {
    const pairs = d.pairs.slice(), all = pairs.map((q) => q[1]); let i = 0, anim = 0, shake = 0, opts = []; const flowers = [];
    const deal = () => { const right = pairs[i][1], o = [right]; while (o.length < 3) { const w = all[(this.R() * all.length) | 0]; if (!o.includes(w)) o.push(w); } for (let k = 2; k > 0; k--) { const j = (this.R() * (k + 1)) | 0; [o[k], o[j]] = [o[j], o[k]]; } opts = o.map((w) => ({ w, off: false })); }; deal();
    const rect = (k) => { const col = this.W < 620, w = col ? Math.min(330, this.W - 48) : Math.min(230, (this.W - 90) / 3), h = 54; return col ? [this.cx - w / 2, this.H * 0.62 + k * 64 - 10, w, h] : [this.cx + (k - 1) * (w + 16) - w / 2, this.H * 0.74, w, h]; };
    const pick = (k) => { if (anim || !opts[k] || opts[k].off || this.finished) return; if (opts[k].w === pairs[i][1]) { anim = 0.001; this.snd.chime(i + 1); for (let q = 0; q < 40; q++) this.spark(this.cx, this.H * 0.4, 190, this.act.color); } else { opts[k].off = true; shake = 0.4; this.snd.low(); this.say(T('in_try')); } };
    return {
      pick,
      step: (dt) => { shake = Math.max(0, shake - dt); if (this.tap && !anim) for (let k = 0; k < 3; k++) { const [x, y, w, h] = rect(k); if (this.tap[0] > x && this.tap[0] < x + w && this.tap[1] > y && this.tap[1] < y + h) pick(k); } if (anim) { anim += dt; if (anim > 1.5) { flowers.push(i); i++; anim = 0; if (i >= pairs.length) return true; deal(); } } return false; },
      draw: () => {
        const g = this.g, j = Math.min(i, pairs.length - 1), x = this.cx + Math.sin(shake * 50) * shake * 18, y = this.H * 0.4, r = Math.min(120, this.U * 0.17), k = clamp(anim / 0.8), n = 14;
        g.save(); g.translate(x, y); g.rotate(this.t * 0.1); if (k < 1) { g.globalAlpha = 1 - k; g.beginPath(); for (let a = 0; a < n * 2; a++) { const q = (a / (n * 2)) * TAU, l = a % 2 ? r * 1.32 : r * 0.92; g.lineTo(Math.cos(q) * l, Math.sin(q) * l); } g.closePath(); g.fillStyle = '#3b1626'; g.strokeStyle = '#b8596a'; g.lineWidth = 2; g.fill(); g.stroke(); } if (k > 0) { g.globalAlpha = k; for (let a = 0; a < 8; a++) { g.save(); g.rotate((a / 8) * TAU); g.fillStyle = this.act.color; g.beginPath(); g.ellipse(r * 0.75 * k, 0, r * 0.58 * k, r * 0.3 * k, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = '#fff6dd'; g.beginPath(); g.arc(0, 0, r * 0.62, 0, TAU); g.fill(); } g.restore();
        g.globalAlpha = 1; const word = k > 0.5 ? pairs[j][1] : pairs[j][0], size = Math.min(25, (r * 3.2) / Math.max(5, word.length)); this.text(word, x, y, Math.max(15, size), k > 0.5 ? '#5a1c2a' : '#ffe2dc', 700);
        flowers.forEach((_, q) => { const fx = this.cx + (q - (pairs.length - 1) / 2) * 34, fy = this.H * 0.4 - r * 1.32 - 34; for (let a = 0; a < 6; a++) { g.fillStyle = this.act.color; g.beginPath(); g.arc(fx + Math.cos((a / 6) * TAU) * 6, fy + Math.sin((a / 6) * TAU) * 6, 5, 0, TAU); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(fx, fy, 4, 0, TAU); g.fill(); });
        if (!anim && i < pairs.length) opts.forEach((o, q) => { const [bx, by, w, h] = rect(q), hov = this.p.on && this.p.x > bx && this.p.x < bx + w && this.p.y > by && this.p.y < by + h; g.globalAlpha = o.off ? 0.3 : 1; g.fillStyle = hov && !o.off ? '#ffe2a6' : '#fbf1df'; g.beginPath(); g.roundRect(bx, by, w, h, 27); g.fill(); this.text(o.w, bx + w / 2, by + h / 2 + 1, 18, '#4a1420'); g.globalAlpha = 1; }); this.bar((i + (anim ? 1 : 0)) / pairs.length);
      },
    };
  }

  // 5. The gap between what happens and what you do.
  pause(d) {
    let i = 0, q = 0, st = 0, ok = 0; const G = 3.4, WIN = 1.7;
    return {
      step: (dt) => { if (st > 0) { st -= dt; if (st <= 0) { q = 0; if (ok) { i++; ok = 0; } } return i >= d.words.length; } q += dt; if (this.tap) { if (q < G) { st = 1.5; ok = 0; this.snd.low(); this.say(T('in_early')); } else { st = 1.7; ok = 1; this.snd.chime(i + 1); for (let k = 0; k < 40; k++) this.spark(this.cx, this.cy, 200, this.act.color); } } if (q > G + WIN) { st = 1.3; ok = 0; this.say(T('in_late')); } return false; },
      draw: () => {
        const g = this.g, R = Math.min(170, this.U * 0.25), k = clamp(q / G), gold = q >= G && st <= 0, x = this.cx, y = this.cy; const w = d.words[Math.min(i, d.words.length - 1)];
        g.strokeStyle = 'rgba(255,217,138,.8)'; g.lineWidth = 3; g.setLineDash([4, 9]); g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.setLineDash([]); g.globalCompositeOperation = 'lighter'; this.glow(x, y, R * (gold || ok ? 1.35 : 0.5 + k * 0.4), gold || ok ? '#ffc95c' : '#c9566a', gold || ok ? 0.8 : 0.35); g.globalCompositeOperation = 'source-over';
        if (st <= 0) { g.strokeStyle = gold ? '#ffe09a' : `rgb(${lerp(226, 160, k)},${lerp(90, 190, k)},${lerp(100, 235, k)})`; g.lineWidth = gold ? 9 : 5; g.beginPath(); g.arc(x, y, Math.max(12, R * (gold ? 1 : k)), 0, TAU); g.stroke(); }
        this.text(ok ? d.reply : w, x, y - R - 44, Math.min(25, this.W / 17), '#fff1d6', 700); this.text(st > 0 ? (ok ? '✿' : '…') : gold ? T('in_now') : T('in_wait'), x, y, gold ? 25 : 19, gold ? '#5a1c10' : '#fff3dc', 700); this.bar(i / d.words.length);
      },
    };
  }

  // 6. Sakash: rest a ray of light on every soul.
  sakash() {
    const R = this.R, S = []; const n = 13; for (let i = 0; i < n; i++) { const ring = i < 5 ? 0 : 1, m = ring ? 8 : 5, a = ((ring ? i - 5 : i) / m) * TAU + ring * 0.35 + R() * 0.16; S.push({ a, r: ring ? 0.38 : 0.22, v: 0, k: R() * 9, lit: false }); }
    const pos = (s) => [this.cx + Math.cos(s.a) * s.r * this.U * (this.W > this.H ? 1.5 : 0.98), this.cy + Math.sin(s.a) * s.r * this.U * 0.95 + Math.sin(this.t + s.k) * 4]; let c = 0;
    return {
      step: (dt) => { for (const s of S) { if (s.lit) continue; const [x, y] = pos(s); if (this.p.on && Math.hypot(x - this.p.x, y - this.p.y) < 50) s.v += dt * 1.15; for (const o of S) if (o.lit && o !== s) { const [ox, oy] = pos(o); if (Math.hypot(ox - x, oy - y) < this.U * 0.3) s.v += dt * 0.035; } if (s.v >= 1) { s.lit = true; c++; this.snd.chime(c); for (let i = 0; i < 16; i++) this.spark(x, y, 110, this.act.color); } } return c === n; },
      draw: () => {
        const g = this.g, x = this.cx, y = this.cy; g.globalCompositeOperation = 'lighter'; for (const s of S) if (s.lit) { const [sx, sy] = pos(s); g.strokeStyle = 'rgba(255,214,140,.28)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(sx, sy); g.stroke(); for (const o of S) if (o.lit && o !== s) { const [ox, oy] = pos(o); if (Math.hypot(ox - sx, oy - sy) < this.U * 0.3) { g.beginPath(); g.moveTo(sx, sy); g.lineTo(ox, oy); g.stroke(); } } }
        if (this.p.on) { const a = Math.atan2(this.p.y - y, this.p.x - x), l = Math.hypot(this.p.x - x, this.p.y - y), q = g.createLinearGradient(x, y, this.p.x, this.p.y); q.addColorStop(0, 'rgba(255,236,190,.75)'); q.addColorStop(1, 'rgba(255,200,120,.25)'); g.fillStyle = q; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -4); g.lineTo(l, -20); g.lineTo(l, 20); g.lineTo(0, 4); g.fill(); g.restore(); } this.glow(x, y, 56 + Math.sin(this.t * 2) * 5 + c * 4, this.act.color, 0.95); g.globalCompositeOperation = 'source-over';
        for (const s of S) { const [sx, sy] = pos(s), v = clamp(s.v); g.save(); g.translate(sx, sy); g.scale(38, 38); g.fillStyle = `rgba(${lerp(120, 255, v)},${lerp(108, 226, v)},${lerp(140, 170, v)},${0.4 + v * 0.5})`; g.beginPath(); g.arc(0, -0.36, 0.2, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-0.38, 0.5); g.quadraticCurveTo(-0.36, -0.12, 0, -0.12); g.quadraticCurveTo(0.36, -0.12, 0.38, 0.5); g.fill(); g.restore(); if (v > 0) { g.globalCompositeOperation = 'lighter'; this.glow(sx, sy - 14, 8 + v * 22, '#ffe2a6', v); g.globalCompositeOperation = 'source-over'; } } this.mylight(); this.bar(c / n);
      },
    };
  }
}
