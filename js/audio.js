// All sound is synthesised in the browser: tanpura drone, soft flute phrases, bells. No audio files.
const SA = 138.59; // C#3
const BHUPALI = [0, 2, 4, 7, 9, 12, 14, 16];

export class Sound {
  constructor() { this.ctx = null; this.vol = 0.7; this.voice = true; this.calm = 0; this.voices = []; if ('speechSynthesis' in window) { const f = () => { this.voices = speechSynthesis.getVoices(); }; f(); speechSynthesis.addEventListener?.('voiceschanged', f); } }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A();
    this.master = c.createGain(); this.master.gain.value = this.vol; const comp = c.createDynamicsCompressor(); this.master.connect(comp).connect(c.destination);
    const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.5; this.rev.connect(rg).connect(this.master);
    this.drone = c.createGain(); this.drone.gain.value = 0.32; this.drone.connect(this.master); this.drone.connect(this.rev);
    const re = new Float32Array(16), im = new Float32Array(16); for (let i = 1; i < 16; i++) im[i] = (1 / Math.pow(i, 0.9)) * (i % 3 === 0 ? 1.3 : 1); this.wave = c.createPeriodicWave(re, im);
    // wind
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), nd = nb.getChannelData(0); let last = 0; for (let i = 0; i < nd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3; } const wind = c.createBufferSource(); wind.buffer = nb; wind.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 0.4; this.wind = c.createGain(); this.wind.gain.value = 0.1; wind.connect(wf).connect(this.wind).connect(this.master); wind.start(); this.noise = nb;
    this.next = c.currentTime + 0.1; this.step = 0; this.flAt = c.currentTime + 5; this.timer = setInterval(() => this.#schedule(), 200);
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }

  #schedule() {
    const c = this.ctx; if (document.hidden) { this.next = c.currentTime + 0.3; this.flAt = c.currentTime + 3; return; }
    while (this.next < c.currentTime + 0.5) { const seq = [0.75, 1, 1, 0.5]; this.#pluck(SA * seq[this.step % 4], this.next, this.step % 4 === 3 ? 0.2 : 0.14); this.step++; this.next += this.calm ? 1.35 : 1.05; }
    if (this.flAt < c.currentTime + 0.5) { let t = this.flAt, n = 2 + ((Math.random() * 4) | 0), i = 2 + ((Math.random() * 4) | 0); for (let k = 0; k < n; k++) { const d = (this.calm ? 1.8 : 1.0) + Math.random() * 1.4; this.#flute(SA * 2 * Math.pow(2, BHUPALI[i] / 12), t, d, this.calm ? 0.03 : 0.042); i = Math.max(0, Math.min(BHUPALI.length - 1, i + ((Math.random() * 3) | 0) - 1)); t += d * 0.9; } this.flAt = t + (this.calm ? 9 : 5) + Math.random() * 6; }
  }
  #pluck(f, t, g) { const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), v = c.createGain(); o.setPeriodicWave(this.wave); o2.setPeriodicWave(this.wave); o.frequency.value = f; o2.frequency.value = f * 1.0022; lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2300, t + 0.35); lp.frequency.exponentialRampToValueAtTime(350, t + 4); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.03); v.gain.exponentialRampToValueAtTime(0.0008, t + 5); o.connect(lp); o2.connect(lp); lp.connect(v).connect(this.drone); o.start(t); o2.start(t); o.stop(t + 5.1); o2.stop(t + 5.1); }
  #flute(f, t, d, g) { const c = this.ctx, o = c.createOscillator(), h = c.createOscillator(), hg = c.createGain(), v = c.createGain(), vb = c.createOscillator(), vg = c.createGain(); o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14); h.type = 'triangle'; h.frequency.value = f * 2; hg.gain.value = 0.12; vb.frequency.value = 5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.007, t + d * 0.6); vb.connect(vg).connect(o.frequency); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.18); v.gain.setValueAtTime(g, t + d * 0.6); v.gain.linearRampToValueAtTime(0, t + d + 0.3); o.connect(v); h.connect(hg).connect(v); v.connect(this.rev); v.connect(this.master); [o, h, vb].forEach((x) => { x.start(t); x.stop(t + d + 0.4); }); }
  bell(f = 554, g = 0.16, dur = 4) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; [1, 2.01, 2.76, 4.1, 5.4].forEach((m, i) => { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = f * m; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g / (i + 1.2), t + 0.006); v.gain.exponentialRampToValueAtTime(0.0005, t + dur / (1 + i * 0.5)); o.connect(v); v.connect(this.master); v.connect(this.rev); o.start(t); o.stop(t + dur); }); }
  chime(k = 0) { this.bell(SA * 4 * Math.pow(2, BHUPALI[k % 8] / 12), 0.07, 1.6); }
  om() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; [1, 1.5, 2, 3].forEach((m, i) => { const o = c.createOscillator(), v = c.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = SA * m; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.09 / (i + 1), t + 0.12); v.gain.exponentialRampToValueAtTime(0.0005, t + 1.8); o.connect(v); v.connect(this.master); v.connect(this.rev); o.start(t); o.stop(t + 1.9); }); }
  low() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), v = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.5); v.gain.setValueAtTime(0.14, t); v.gain.exponentialRampToValueAtTime(0.0006, t + 0.6); o.connect(v).connect(this.master); o.start(t); o.stop(t + 0.65); }

  // Spoken guidance with the voices already on the device. Resolves when finished, or at once if unavailable.
  say(text, lang, kind) {
    if (!this.voice || !('speechSynthesis' in window)) return Promise.resolve(false);
    const vs = this.voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(lang)); if (!vs.length) return Promise.resolve(false);
    const fem = /female|swara|kalpana|neerja|heera|zira|aria|jenny|samantha|lekha|veena|google हिन्दी|google uk english female|sonia|ananya/i, mal = /\bmale|madhur|hemant|prabhat|ravi|david|mark|guy|rishi|daniel|google uk english male|ryan/i, want = kind === 'sister' ? fem : mal;
    const score = (v) => (want.test(v.name) ? 4 : 0) + (/-in/i.test(v.lang.replace('_', '-')) ? 2 : 0) + (/natural|neural|google|online/i.test(v.name) ? 1.5 : 0);
    const v = vs.slice().sort((a, b) => score(b) - score(a))[0];
    return new Promise((res) => { const u = new SpeechSynthesisUtterance(text.replace(/[“”"]/g, '')); u.voice = v; u.lang = v.lang; u.rate = 0.82; u.pitch = kind === 'sister' ? 1.03 : 0.92; u.volume = Math.min(1, this.vol + 0.25); let done = false; const end = () => { if (!done) { done = true; clearTimeout(to); res(true); } }; const to = setTimeout(end, 3000 + text.length * 130); u.onend = end; u.onerror = end; this.utter = u; speechSynthesis.speak(u); });
  }
  hush() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }
}
