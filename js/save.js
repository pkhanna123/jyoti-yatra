// Progress lives only in this browser (localStorage). Nothing is sent anywhere.
const KEY = 'jyoti-yatra-v1';
const blank = () => ({ lang: null, who: 'sister', started: false, learned: false, lit: [], jewels: [], final: false, medSec: 0, returns: 0, voice: true, vol: 0.7, quality: null, murli: {}, pos: null });
export const save = blank();
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* storage unavailable: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } }
export function reset() { const { lang, who, voice, vol, quality } = save; Object.assign(save, blank(), { lang, who, voice, vol, quality }); store(); }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function streak(entries, today = new Date()) { // consecutive days ending today, or yesterday if today is not written yet
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate()); if (!entries[dayKey(d)]) d.setDate(d.getDate() - 1); let n = 0; while (entries[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n;
}
