// Panels: title, act card, meditation choice, quiz, reward, map, Murli, how-to, settings, finale.
import { ACTS, CAMPUS, JEWELS, SITE, MURLI_URL, YT } from './data.js';
import { T, getLang, setLang, setWho, gender } from './i18n.js';
import { save, store, reset, dayKey, streak } from './save.js';
import { H, NX, NZ, BIOME, HALF_X, HALF_Z, PLACES, HOME } from './geo.js';

const $ = (s) => document.querySelector(s);
const panel = $('#panel'), sheet = $('#sheet');
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ext = (url, label) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;
const fill = (a) => { const d = a[getLang()]; return { ...d, swaman: gender(d.swaman), reply: d.reply && gender(d.reply) }; };
export const actText = fill;
export const mmss = (s) => T('min', { m: Math.floor(s / 60), s: Math.round(s % 60) });

export class UI {
  constructor(game) {
    this.G = game; this.open = null; this.onX = null;
    document.querySelectorAll('#menu button').forEach((b) => b.addEventListener('click', () => this.show(b.dataset.open)));
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.open && this.onX) { this.onX(); } });
    this.labels();
  }
  labels() {
    document.querySelectorAll('#menu button').forEach((b) => { b.textContent = T(b.dataset.open); }); $('#peaceL').textContent = T('peace');
    $('#keys').innerHTML = [['WASD', 'k_move'], ['Shift', 'k_run'], ['F', 'k_pulse'], ['G', 'k_fly'], ['C', 'k_sit']].map(([k, t]) => `<span><kbd>${k}</kbd>${T(t)}</span>`).join('');
    const b = { om: 'b_om', fly: 'b_fly', sit: 'b_sit' }; for (const k in b) $(`#tb [data-k=${k}]`).textContent = T(b[k]); $('#medEnd').textContent = T('med_end'); $('#medWander').textContent = T('med_wander'); $('#chSkip').textContent = T('ch_skip'); this.mala();
  }
  mala(next) { $('#mala').innerHTML = ACTS.map((a, i) => `<i class="${save.lit.includes(a.id) ? 'on' : ''}${i === next ? ' now' : ''}"></i>`).join(''); $('#mala').setAttribute('aria-label', `${save.lit.length} / 18 ${T('lights')}`); }
  toast(html, gem, ms = 3400) { const d = document.createElement('div'); d.className = `toast${gem ? ' gem' : ''}`; d.innerHTML = html; const box = $('#toasts'); while (box.children.length > 1) box.firstChild.remove(); box.append(d); setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 700); }

  sheet(html, { cls = '', x = true, onClose } = {}) {
    sheet.className = cls; panel.className = cls === 'title' ? 'title' : ''; sheet.innerHTML = (x ? `<button class="x" aria-label="${T('close')}">×</button>` : '') + html; panel.hidden = false; sheet.scrollTop = 0; this.open = cls || 'sheet'; this.G.pause(true);
    this.onX = x ? () => { this.close(); onClose?.(); } : null; if (x) sheet.querySelector('.x').addEventListener('click', this.onX); (sheet.querySelector('.go') || sheet.querySelector('button:not(.x)') || sheet.querySelector('button'))?.focus({ preventScroll: true }); return sheet;
  }
  close() { panel.hidden = true; this.open = null; this.onX = null; sheet.innerHTML = ''; this.G.pause(false); this.G.focusView(); }
  on(sel, fn) { sheet.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b))); }
  show(k) { this[k]?.(); }

  title(done) {
    const L = getLang(); const go = save.started && (save.learned || save.lit.length);
    this.sheet(`<div class="lang"><button data-l="en" class="${L === 'en' ? 'sel' : ''}">English</button><button data-l="hi" class="${L === 'hi' ? 'sel' : ''}">हिंदी</button></div>
      <h1>${T('title')}</h1><p class="sub">${T('subtitle')}</p><p>${T('choose')}</p>
      <div class="who"><button data-w="sister" class="${save.who === 'sister' ? 'sel' : ''}">${T('sister')}</button><button data-w="brother" class="${save.who === 'brother' ? 'sel' : ''}">${T('brother')}</button></div>
      <button class="go">${go ? `${T('resume')} (${save.lit.length}/18)` : T('begin')}</button><p class="cr">${ext(SITE + (L === 'hi' ? '/hi/' : '/'), T('credit'))}</p>`, { cls: 'title', x: false });
    this.on('[data-l]', (b) => { save.lang = b.dataset.l; setLang(save.lang); store(); this.labels(); this.title(done); });
    this.on('[data-w]', (b) => { save.who = b.dataset.w; setWho(save.who); store(); this.G.setWho(save.who); this.title(done); });
    this.on('.go', () => { this.close(); done(go); });
  }
  intro(done) { let i = 0; const s = ['in1', 'in2', 'in3']; const step = () => { this.sheet(`<p class="meta">${T('in_t')}</p><h2 style="padding:0;font-size:clamp(23px,3.2vw,32px);line-height:1.42">${T(s[i])}</h2>${i === 1 ? `<p style="margin-top:14px">${T('why12')}</p>` : ''}<div class="row"><button class="go">${i < 2 ? T('next') : T('begin')}</button></div>`, { x: false }); this.on('.go', () => { i++; if (i < 3) step(); else { this.close(); done(); } }); }; step(); }

  act(i, cb) {
    const a = ACTS[i], d = fill(a), L = getLang(), lit = save.lit.includes(a.id);
    this.sheet(`<p class="meta">${T('act_of', { n: i + 1 })} · ${T('gita', { n: i + 1 })} · ${d.place}</p><h2>${d.name}</h2><p class="act">${d.act}</p><p>${d.about}</p>
      <dl class="facts"><div><dt>${T('heals')}</dt><dd>${d.heals}</dd></div><div><dt>${T('gift')}</dt><dd>${d.gift}</dd></div><div><dt>${T('centre')}</dt><dd>${d.centre}</dd></div></dl>
      <p class="meta">${T(a.trad ? 'twelve' : 'six')}. ${ext(`${SITE}${L === 'hi' ? '/hi' : ''}/18-jyotirlinga/${a.id}/`, T('read_more'))}</p>
      <div class="row"><button class="go">${lit ? T('med_begin') : T('start_ch')}</button><button class="alt" data-o>${lit ? T('start_ch') : T('just_sit')}</button></div>`);
    this.on('.go', () => { this.close(); (lit ? cb.sit : cb.challenge)(); }); this.on('[data-o]', () => { this.close(); (lit ? cb.challenge : cb.sit)(); });
  }
  length(name, cb) {
    this.sheet(`<p class="meta">${name}</p><h2>${T('med_len')}</h2><p style="margin-top:8px">${T('med_note')}</p><div class="row" role="group">${[['med_s', 120], ['med_m', 300], ['med_l', 720]].map(([k, s]) => `<button class="alt" data-s="${s}">${T(k)}</button>`).join('')}</div>${save.voice && !this.G.hasVoice() ? `<p class="meta" style="margin-top:18px">${T('novoice')}</p>` : ''}`);
    this.on('[data-s]', (b) => { this.close(); cb(+b.dataset.s); });
  }
  quiz(i, done) {
    const a = ACTS[i], d = fill(a), others = ACTS.filter((_, k) => k !== i); const pick = [others[(i * 5 + 3) % 17], others[(i * 7 + 8) % 17]].filter((v, k, s) => s.indexOf(v) === k); if (pick.length < 2) pick.push(others[(i + 1) % 17]); const o = [a, ...pick]; const r = i % 3; [o[0], o[r]] = [o[r], o[0]];
    this.sheet(`<p class="meta">${T('quiz')}</p><h2>${T('quiz_q', { name: d.name })}</h2><div class="opts">${o.map((q) => `<button data-id="${q.id}">${fill(q).act}</button>`).join('')}</div><p class="act" id="qr" style="min-height:1.4em;margin-top:14px" aria-live="polite"></p>`, { x: false });
    this.on('[data-id]', (b) => { if (b.dataset.id === a.id) { b.classList.add('ok'); this.G.sound.chime(4); sheet.querySelectorAll('.opts button').forEach((q) => { q.disabled = true; }); $('#qr').textContent = T('quiz_yes'); setTimeout(() => { this.close(); done(); }, 900); } else { b.classList.add('no'); b.disabled = true; $('#qr').textContent = T('quiz_no', { name: fill(ACTS.find((q) => q.id === b.dataset.id)).name }); } });
  }
  learnQuiz(done) { let k = 0; const Q = T('lq'); const step = () => { const [q, o, r] = Q[k]; this.sheet(`<p class="meta">${T('quiz')} · ${k + 1}/3</p><h2>${q}</h2><div class="opts">${o.map((s, i) => `<button data-i="${i}">${s}</button>`).join('')}</div>`, { x: false }); this.on('[data-i]', (b) => { if (+b.dataset.i === r) { b.classList.add('ok'); this.G.sound.chime(k + 2); setTimeout(() => { k++; if (k < 3) step(); else { this.close(); done(); } }, 650); } else { b.classList.add('no'); b.disabled = true; } }); }; step(); }
  reward(i, stats, done) {
    const a = ACTS[i], d = fill(a); this.sheet(`<p class="meta">${save.lit.length} / 18 ${T('lights')}</p><h2>${T('rw_lit', { name: d.name })}</h2><dl class="facts" style="grid-template-columns:1fr 2fr"><div><dt>${T('rw_gift')}</dt><dd>${d.gift}</dd></div><div><dt>${T('rw_carry')}</dt><dd>${d.swaman}</dd></div></dl>
      <p>${T('rw_sat', { m: mmss(stats.sec), n: stats.returns })} ${T('rw_ask')}</p><p style="margin-top:10px">${ext(YT(a.yt), T('full_audio', { n: a.mins }))}</p><div class="row"><button class="go">${T('rw_go')}</button></div>`, { x: false }); this.on('.go', () => { this.close(); done(); });
  }

  map(sel) {
    const nx = this.G.nextIndex(); if (sel === undefined) sel = nx >= 0 ? nx : 0; this.sheet(`<h2>${T('map_t')}</h2><p class="meta">${T('map_s')}</p><div class="mapw"><canvas width="720" height="864" aria-hidden="true"></canvas><div><div class="pick"></div><div class="list"></div></div></div>`, { cls: 'wide' });
    const cv = sheet.querySelector('canvas'), g = cv.getContext('2d'), W = cv.width, Hh = cv.height; const mx = (x) => ((x + HALF_X) / (2 * HALF_X)) * W, mz = (z) => ((z + HALF_Z) / (2 * HALF_Z)) * Hh;
    if (!this.base) { const b = this.base = document.createElement('canvas'); b.width = NX; b.height = NZ; const c = b.getContext('2d'), im = c.createImageData(NX, NZ); for (let k = 0; k < NX * NZ; k++) { const h = H[k], e = h - H[Math.max(0, k - NX - 1)], s = BIOME[k * 4 + 1] / 255, sa = BIOME[k * 4 + 2] / 255, gr = BIOME[k * 4] / 255; let r, q, u; if (h < 0) { const t = Math.min(1, -h / 7); r = 150 - t * 62; q = 190 - t * 52; u = 190 - t * 28; } else { r = 226 - gr * 62 + sa * 12; q = 205 - gr * 16; u = 150 - gr * 44 + sa * 18; r += (250 - r) * s; q += (250 - q) * s; u += (252 - u) * s; const l = 1 + Math.max(-0.32, Math.min(0.26, e * 0.035)); r *= l; q *= l; u *= l; } im.data.set([r, q, u, 255], k * 4); } c.putImageData(im, 0, 0); }
    const P = this.G.playerPos(); const draw = () => { g.imageSmoothingEnabled = true; g.drawImage(this.base, 0, 0, W, Hh); g.font = '600 17px Mukta,"Nirmala UI",sans-serif'; g.textBaseline = 'middle'; const pts = [...PLACES.map((p, i) => ({ x: mx(p.x), y: mz(p.z), i, on: save.lit.includes(p.act.id), n: i + 1 })), { x: mx(HOME.x), y: mz(HOME.z), i: -1, on: true, n: 'ॐ' }]; for (const p of pts) { const s = p.i === sel; g.beginPath(); g.ellipse(p.x, p.y, s ? 15 : 11.5, s ? 18 : 14, 0, 0, 7); g.fillStyle = p.on ? '#ffb937' : '#fff8ea'; g.shadowColor = p.on ? '#ff9d2e' : 'rgba(61,18,32,.6)'; g.shadowBlur = p.on ? 16 : 4; g.fill(); g.shadowBlur = 0; g.lineWidth = s ? 3.5 : 1.6; g.strokeStyle = s ? '#b8341f' : '#3d1220'; g.stroke(); g.fillStyle = '#3d1220'; g.textAlign = 'center'; g.font = '700 14px Mukta,"Nirmala UI",sans-serif'; g.fillText(p.n, p.x, p.y + 1); } g.save(); g.translate(mx(P.x), mz(P.z)); g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fillStyle = '#1f5fbf'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore(); this.pts = pts; };
    const choose = (i) => { sel = i; draw(); const box = sheet.querySelector('.pick'), can = save.learned; if (i < 0) box.innerHTML = `<h3 style="margin-top:0">${T('map_home')}</h3><p class="meta">${T('in_t')}</p>`; else { const d = fill(ACTS[i]), on = save.lit.includes(ACTS[i].id); box.innerHTML = `<h3 style="margin-top:0">${i + 1}. ${d.name}</h3><p class="meta">${d.place} · ${T(on ? 'lit' : 'unlit')} · ${CAMPUS[ACTS[i].campus][getLang()]}</p><p>${d.act}</p>`; } box.innerHTML += can ? `<div class="row" style="margin:10px 0 14px"><button class="go" style="padding:11px 22px">${T('map_fly')}</button></div>` : `<p class="meta">${T('t_first')}</p>`; box.querySelector('.go')?.addEventListener('click', () => { this.close(); this.G.flyTo(sel); }); sheet.querySelectorAll('.list button').forEach((b) => b.classList.toggle('sel', +b.dataset.i === i)); };
    sheet.querySelector('.list').innerHTML = [`<button data-i="-1"><i class="on"></i>${T('map_home')}</button>`, ...ACTS.map((a, i) => `<button data-i="${i}"><i class="${save.lit.includes(a.id) ? 'on' : ''}"></i>${i + 1}. ${fill(a).name}</button>`)].join(''); this.on('.list button', (b) => choose(+b.dataset.i));
    cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * Hh; const b = this.pts.map((p) => [Math.hypot(p.x - x, p.y - y), p.i]).sort((p, q) => p[0] - q[0])[0]; if (b[0] < 60) choose(b[1]); }); choose(sel);
  }

  murli() {
    const k = dayKey(), e = save.murli[k] || {}, L = getLang(); const date = new Date().toLocaleDateString(L === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const days = Object.keys(save.murli).sort().reverse(), past = days.filter((d) => d !== k).slice(0, 14); let ch = (e.chart || [0, 0, 0, 0]).slice();
    this.sheet(`<p class="meta">${date}</p><h2>${T('mu_t')}</h2><p style="margin-top:8px">${T('mu_what')}</p><div class="nums"><span><b>${streak(save.murli)}</b>${T('mu_streak')}</span><span><b>${days.length}</b>${T('mu_total')}</span></div>
      <h3>1. ${T('mu_1')}</h3><p>${ext(MURLI_URL, T('mu_open'))}</p><p class="meta">${T('mu_1s')}</p>
      <h3>2. ${T('mu_2')}</h3><label for="fp">${T('f_point')}</label><textarea id="fp" rows="2" maxlength="600">${esc(e.point || '')}</textarea><label for="fb">${T('f_bless')}</label><input id="fb" type="text" maxlength="300" value="${esc(e.bless || '')}">
      <h3>3. ${T('mu_3')}</h3><label for="fd" style="margin-top:4px">${T('f_do')}</label><input id="fd" type="text" maxlength="300" value="${esc(e.act || '')}">
      <h3>${T('ch_t')}</h3><p class="meta">${T('ch_s')}</p><div class="chart">${T('sub').map((s, i) => `<div>${s}<span>${[1, 2, 3].map((n) => `<button data-c="${i},${n}" aria-label="${s} ${n}/3"></button>`).join('')}</span></div>`).join('')}</div>
      <div class="row"><button class="go">${T('mu_save')}</button><button class="alt" data-sil>${T('mu_silence')}</button></div><p id="mm" class="act" style="min-height:1.3em;margin:12px 0 0" aria-live="polite"></p><p class="meta">${T('mu_sil_s')}</p>
      <h3>${T('mu_past')}</h3>${past.length ? past.map((d) => { const q = save.murli[d]; return `<div class="past"><b>${d}</b>${esc(q.point || '')}${q.bless ? `<br>${esc(q.bless)}` : ''}</div>`; }).join('') : `<p class="meta">${T('mu_none')}</p>`}`);
    const paint = () => sheet.querySelectorAll('[data-c]').forEach((b) => { const [i, n] = b.dataset.c.split(',').map(Number); b.classList.toggle('on', ch[i] >= n); }); paint(); this.on('[data-c]', (b) => { const [i, n] = b.dataset.c.split(',').map(Number); ch[i] = ch[i] === n ? n - 1 : n; paint(); });
    this.on('.go', () => { const v = (i) => sheet.querySelector(i).value.trim(); if (!v('#fp')) { $('#mm').textContent = T('mu_need'); sheet.querySelector('#fp').focus(); return; } save.murli[k] = { point: v('#fp'), bless: v('#fb'), act: v('#fd'), chart: ch }; store(); this.G.sound.bell(660, 0.1, 2.5); this.murli(); $('#mm').textContent = T('t_saved'); $('#mm').scrollIntoView({ block: 'center' }); });
    this.on('[data-sil]', () => { this.close(); this.G.silence(); });
  }
  how() { this.sheet(`<h2>${T('how_t')}</h2>${T('how_list').map(([h, b]) => `<h3>${h}</h3><p>${b}</p>`).join('')}<p class="meta" style="margin-top:18px">${ext(`${SITE}${getLang() === 'hi' ? '/hi' : ''}/meditation/`, T('read_more'))}</p><div class="row"><button class="go">${T('how_do')}</button></div>`); sheet.scrollTop = 0; this.on('.go', () => { this.close(); this.G.practise(); }); }
  settings() {
    const o = (k, v, l, cur) => `<button class="alt ${cur === v ? 'sel' : ''}" data-k="${k}" data-v="${v}">${l}</button>`; this.sheet(`<h2>${T('settings')}</h2><div style="margin-top:12px">
      <div class="set"><span>${T('st_lang')}</span><div>${o('lang', 'en', 'English', getLang())}${o('lang', 'hi', 'हिंदी', getLang())}</div></div><div class="set"><span>${T('st_who')}</span><div>${o('who', 'sister', T('sister'), save.who)}${o('who', 'brother', T('brother'), save.who)}</div></div>
      <div class="set"><span>${T('st_voice')}</span><div>${o('voice', 'on', T('on'), save.voice ? 'on' : 'off')}${o('voice', 'off', T('off'), save.voice ? 'on' : 'off')}</div></div>${save.voice && !this.G.hasVoice() ? `<p class="meta">${T('novoice')}</p>` : ''}<div class="set"><span>${T('st_vol')}</span><input type="range" min="0" max="1" step="0.05" value="${save.vol}" aria-label="${T('st_vol')}"></div>
      <div class="set"><span>${T('st_q')}</span><div>${o('quality', 'low', T('q_low'), this.G.qName)}${o('quality', 'med', T('q_med'), this.G.qName)}${o('quality', 'high', T('q_high'), this.G.qName)}</div></div>
      <p style="margin-top:16px">${T('jewels')}: ${save.jewels.length} / 18 · ${T('fi_time')}: ${mmss(save.medSec)}</p>${save.jewels.length ? `<p class="meta">${save.jewels.map((j) => gender(JEWELS[getLang()][j])).join(' ')}</p>` : ''}<div class="row"><button class="alt" data-r>${T('st_reset')}</button></div></div>`);
    sheet.querySelector('input').addEventListener('input', (e) => { save.vol = +e.target.value; this.G.sound.setVolume(save.vol); store(); });
    this.on('[data-k]', (b) => { const { k, v } = b.dataset; if (k === 'lang') { save.lang = v; setLang(v); this.labels(); this.G.relabel(); } if (k === 'who') { save.who = v; setWho(v); this.G.setWho(v); this.labels(); } if (k === 'voice') { save.voice = v === 'on'; this.G.sound.voice = save.voice; if (!save.voice) this.G.sound.hush(); } if (k === 'quality') { if (v === this.G.qName) return; save.quality = v; this.G.remember(); store(); location.reload(); return; } store(); this.settings(); });
    this.on('[data-r]', () => { this.sheet(`<h2>${T('st_sure')}</h2><div class="row"><button class="go">${T('no')}</button><button class="alt" data-y>${T('yes')}</button></div>`); this.on('.go', () => this.settings()); this.on('[data-y]', () => { reset(); location.reload(); }); });
  }
  final(done) { this.sheet(`<h2>${T('fi_t')}</h2><p class="act" style="margin-top:12px">${T('fi_1')}</p><p>${T('fi_2')}</p><p style="margin-top:10px">${T('fi_3')}</p><dl class="facts"><div><dt>${T('fi_time')}</dt><dd>${mmss(save.medSec)}</dd></div><div><dt>${T('jewels')}</dt><dd>${save.jewels.length} / 18</dd></div><div><dt>${T('mu_total')}</dt><dd>${Object.keys(save.murli).length}</dd></div></dl><p>${ext(`${SITE}${getLang() === 'hi' ? '/hi' : ''}/meditation/`, T('fi_learn'))}</p><div class="row"><button class="go">${T('fi_go')}</button></div>`, { x: false }); this.on('.go', () => { this.close(); done(); }); }
}
