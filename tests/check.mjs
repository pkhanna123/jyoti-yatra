// Data and logic checks: node tests/check.mjs
import assert from 'node:assert/strict';
import { ACTS, CAMPUS, JEWELS } from '../js/data.js';
globalThis.document = { documentElement: {} };
const { RAW, T, setLang, setWho, gender } = await import('../js/i18n.js');
const { streak, dayKey } = await import('../js/save.js');
const geo = await import('../js/geo.js');
assert.equal(ACTS.length, 18); assert.equal(new Set(ACTS.map((a) => a.id)).size, 18); assert.equal(new Set(ACTS.map((a) => a.yt)).size, 18);
assert.equal(ACTS.filter((a) => a.trad).length, 12, 'twelve traditional Jyotirlingas');
for (const [k, c] of Object.entries(CAMPUS)) assert.equal(ACTS.filter((a) => a.campus === k).length, c.n, `campus ${k}`);
const kinds = {}; for (const a of ACTS) { kinds[a.game] = (kinds[a.game] || 0) + 1; for (const l of ['en', 'hi']) { const d = a[l]; for (const f of ['name', 'place', 'centre', 'act', 'about', 'heals', 'gift', 'vis', 'swaman', 'sakash', 'task']) assert.ok(d[f]?.length > 1, `${a.id}.${l}.${f}`); if (a.game === 'river') assert.ok(d.good.length >= 7 && d.bad.length >= 7); if (a.game === 'transform') { assert.ok(d.pairs.length >= 5); assert.equal(new Set(d.pairs.map((p) => p[1])).size, d.pairs.length); } if (['dissolve', 'focus', 'pause'].includes(a.game)) assert.ok(d.words.length >= 5); if (a.game === 'pause') assert.ok(d.reply); } for (const f of ['words', 'pairs', 'good', 'bad']) assert.equal(a.en[f]?.length, a.hi[f]?.length, `${a.id}.${f} same length`); }
assert.deepEqual(Object.values(kinds), [3, 3, 3, 3, 3, 3]);
assert.equal(JEWELS.en.length, 18); assert.equal(JEWELS.hi.length, 18);
const pairs = (v, p) => { if (Array.isArray(v) && typeof v[0] === 'string') { assert.equal(v.length, 2, p); assert.ok(v.every((s) => s.length), p); assert.equal((v[0].match(/\{\w+\}/g) || []).sort().join(), (v[1].match(/\{\w+\}/g) || []).sort().join(), `placeholders ${p}`); } else if (Array.isArray(v)) v.forEach((x, i) => pairs(x, `${p}[${i}]`)); }; for (const k in RAW) pairs(RAW[k], k);
setLang('hi'); setWho('sister'); assert.match(gender('वह करता हूँ'), /करती हूँ/); setWho('brother'); assert.match(gender('वह करता हूँ'), /करता हूँ/); assert.equal(T('how_list').length, 7); assert.equal(T('lq')[1][2], 1);
const D = (n) => dayKey(new Date(2026, 11, n)); assert.equal(streak({ [D(27)]: 1, [D(26)]: 1, [D(24)]: 1 }, new Date(2026, 11, 27)), 2); assert.equal(streak({ [D(26)]: 1 }, new Date(2026, 11, 27)), 1); assert.equal(streak({}, new Date(2026, 11, 27)), 0); assert.equal(streak({ '2026-12-31': 1, '2027-01-01': 1 }, new Date(2027, 0, 1)), 2);
geo.buildHeights(); for (const p of geo.PLACES) { assert.ok(p.y > 1.5, `${p.act.id} is on land`); for (let a = 0; a < 6.28; a += 0.4) assert.ok(Math.abs(geo.heightAt(p.x + Math.cos(a) * 13, p.z + Math.sin(a) * 13) - p.y) < 1, `${p.act.id} ground is level`); for (const q of geo.PLACES) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 38, `${p.act.id} and ${q.act.id} are apart`); assert.ok(Math.hypot(p.x - geo.HOME.x, p.z - geo.HOME.z) > 70); }
console.log('All checks passed: 18 acts, both languages, map, streak.');
