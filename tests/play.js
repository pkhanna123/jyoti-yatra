// A robot player for testing. Open the game, then in the browser console:
//   const bot = await import('/tests/play.js'); await bot.begin(); await bot.all();
// It uses the same buttons, keys and pointer events a person does. Only the clock is made faster.
import { ACTS } from '../js/data.js';
import { PLACES } from '../js/geo.js';
import { save } from '../js/save.js';
import { T, getLang } from '../js/i18n.js';

const G = window.game, $ = (s) => document.querySelector(s), W = window;
export const w = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (f, ms = 60000, what = String(f)) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error(`timeout: ${what}`); await w(40); } };
export const text = () => ($('#panel').hidden ? '' : $('#sheet').innerText);
export const click = (s) => { const b = $(`#sheet ${s}`); if (!b) throw new Error(`no ${s} in: ${text()}`); b.click(); };
export const key = async (code, ms = 80) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); await w(ms); dispatchEvent(new KeyboardEvent('keyup', { code })); };
export const log = [], errors = []; W.stage = ''; W.fast = 0; W.hold = 0;
addEventListener('error', (e) => errors.push(e.message)); addEventListener('unhandledrejection', (e) => errors.push(String(e.reason?.stack || e.reason)));
setInterval(() => { if (!W.fast) return; G.t += W.fast; if (G.mode === 'cine') for (let i = 0; i < 4; i++) G.step(0.05); }, 16);

// Watch what the challenge draws, so the robot can aim at it.
const I = G.inner, seen = [], glows = [], dT = I.text.bind(I), dG = I.glow.bind(I), cv = $('#inner'); cv.setPointerCapture = () => {};
I.text = (s, x, y, ...r) => { seen.push([s, x, y]); return dT(s, x, y, ...r); }; I.glow = (x, y, r, ...q) => { glows.push([x, y, r]); return dG(x, y, r, ...q); };
const at = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', bubbles: true })), tap = (o) => { at('pointerdown', o[1], o[2]); at('pointerup', o[1], o[2]); };
export async function challenge(a) {
  const d = a[getLang()]; let k = 0;
  while (I.run) {
    const s = seen.splice(0), g = glows.splice(0);
    if (a.game === 'dissolve') { const o = s.findLast((q) => d.words.includes(q[0])); if (o) at('pointermove', o[1], o[2]); }
    if (a.game === 'focus') { const o = g.findLast((q) => q[2] > 30 && q[2] !== 34); if (o) at('pointermove', o[0], o[1]); }
    if (a.game === 'river') { const o = s.findLast((q) => d.good.includes(q[0]) && q[1] > 20); if (o) tap(o); }
    if (a.game === 'transform') { const p = d.pairs.find((q) => s.at(-1) && s.some((z) => z[0] === q[0])), o = p && s.findLast((q) => q[0] === p[1]); if (o) tap(o); }
    if (a.game === 'pause' && s.some((q) => q[0] === T('in_now'))) { tap([0, 400, 300]); await w(300); }
    if (a.game === 'sakash') { k += 0.05; const r = Math.floor(k / 6.4) % 2 ? 0.38 : 0.22, sx = I.W > I.H ? 1.5 : 0.98; at('pointermove', I.cx + Math.cos(k) * r * I.U * sx, I.cy + Math.sin(k) * r * I.U * 0.95); }
    await w(60);
  }
}
async function sit(speed) { await until(() => $('#sheet [data-s="120"]'), 9000, 'length choice'); click('[data-s="120"]'); await until(() => G.mode === 'med'); W.stage = 'med'; W.fast = speed; }
export function early() { // a frame stamped before the last one must not throw anyone into the sky
  const y = G.compPos.y; G.frame(G.last - 5000); G.last = performance.now(); if (Math.abs(G.compPos.y - y) > 1) throw new Error(`companion jumped to ${G.compPos.y}`); return true;
}
export async function begin(voice = false) { save.voice = G.sound.voice = voice; click('.go'); await w(300); while (text()) { click('.go'); await w(250); } W.stage = 'walk'; }
export async function learn(speed = 0.5) { const h = G.shr.home.learn; G.pos.set(h.x, h.y, h.z + 3.4); await w(400); await key('KeyE'); await sit(speed); await until(() => $('#sheet .opts')); W.fast = 0; for (const q of T('lq')) { click(`[data-i="${q[2]}"]`); await w(850); } }
export async function act(i, speed = 0.5) {
  const a = ACTS[i], p = PLACES[i], t = performance.now(); G.pos.set(p.x, p.y + 1, p.z + 11.5); G.vel.set(0, 0, 0); await w(400); const prompt = $('#prompt').innerText; await key('KeyE'); await until(text, 4000, 'act card'); W.stage = 'card'; await w(W.hold); click('.go'); await until(() => I.run, 3000); W.stage = 'challenge'; await challenge(a); const secs = Math.round((performance.now() - t) / 1000);
  await sit(speed); await until(() => $('#sheet .opts')); W.stage = 'quiz'; click(`[data-id="${a.id}"]`); await until(() => G.mode === 'cine', 5000); W.stage = 'awaken'; await until(() => $('#sheet .facts'), 20000, 'reward'); W.fast = 0; W.stage = 'reward'; log.push(`${i + 1} ${a.id} ${a.game} ${secs}s lit=${save.lit.length} "${prompt}"`); await w(W.hold); click('.go'); await w(250); W.stage = 'walk';
}
export async function all(from = 0) { if (!save.learned) await learn(); for (let i = from; i < 18; i++) if (!save.lit.includes(ACTS[i].id)) await act(i); return { log, errors }; }
