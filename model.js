import { PRAYERS, dn, fromDn, todayISO, daysInMonth, weekday, addDays } from './logic.js';
import { hijriStr, deedLabel } from './i18n.js';
import * as cloud from './cloud.js';

const LSK = 'namaz.v1.local';
export const model = { profile: null, years: {}, uid: null, mode: 'local', sync: 'idle', undo: [], subs: new Set(), onSync: () => {} };
let memo = {};
export const subscribe = f => { model.subs.add(f); return () => model.subs.delete(f); };
function changed() { memo = {}; model.subs.forEach(f => f()); }

export const DEFAULT_DEEDS = {
  do: [
    { id: 'tilawat', label: 'Tilawat-e-Quran' },
    { id: 'azkar', label: 'Subah/Sham ke Azkar' },
    { id: 'durood', label: 'Durood aur Istighfar' },
    { id: 'nafl', label: 'Nafl (Chasht / Tahajjud)' },
    { id: 'sadqa', label: 'Sadqa ya koi neki' },
    { id: 'walidain', label: 'Walidain / rishtedaron se achha sulook' },
    { id: 'dua', label: 'Dua aur Shukr' },
  ],
  dont: [
    { id: 'music', label: 'No Music' },
    { id: 'movies', label: 'No Movies' },
    { id: 'nsfw', label: 'No NSFW' },
    { id: 'bdsm', label: 'No BDSM' },
    { id: 'gheebat', label: 'No Gheebat / Jhoot / Gali' },
    { id: 'nazar', label: 'Nazar ki hifazat' },
  ],
};
export const defaultWp = () => ({ theme: 'auto', seed: 0, size: 'phone', w: 1080, h: 1920, c1: '#1f5f7a', c2: '#3fa7a3', hijri: true, deeds: true, bg: 'calli', quote: true });
export const defaultProfile = (qazaStart, trackStart, o = {}) => ({
  qazaStart, trackStart, witr: !!o.witr, dailyTarget: o.dailyTarget || 5, hijriOffset: 0, travel: [],
  deeds: JSON.parse(JSON.stringify(DEFAULT_DEEDS)), wp: defaultWp(),
});

/* ---------- persistence ---------- */
const dirtyYears = new Set(); let dirtyProfile = false, timer = null;
function setSync(s) { model.sync = s; model.onSync(s); }
function schedule() { setSync(model.mode === 'cloud' ? 'saving' : 'saved'); clearTimeout(timer); timer = setTimeout(flush, 500); }
function touch(y) { dirtyYears.add(+y); schedule(); }
function touchProfile() { dirtyProfile = true; schedule(); }
function localSave() { try { localStorage.setItem(LSK, JSON.stringify({ profile: model.profile, years: model.years })); } catch (e) { console.warn(e); } }
export async function flush() {
  const ys = [...dirtyYears], pf = dirtyProfile; dirtyYears.clear(); dirtyProfile = false;
  if (!ys.length && !pf) return;
  try {
    if (model.mode === 'cloud') {
      const jobs = [];
      if (pf) jobs.push(cloud.saveProfile(model.uid, model.profile));
      ys.forEach(y => jobs.push(cloud.saveYear(model.uid, y, model.years[y])));
      await Promise.all(jobs);
    } else localSave();
    setSync('saved');
  } catch (e) { console.error(e); ys.forEach(y => dirtyYears.add(y)); if (pf) dirtyProfile = true; setSync('error'); }
}
export const hasLocal = () => { try { return !!JSON.parse(localStorage.getItem(LSK) || 'null')?.profile; } catch { return false; } };
export function readLocal() { try { return JSON.parse(localStorage.getItem(LSK) || 'null'); } catch { return null; } }
export function useLocal(data) {
  model.mode = 'local'; model.uid = null;
  model.profile = data?.profile || null; model.years = data?.years || {};
  setSync('saved'); changed();
}
export async function useCloud(uid, data, migrate) {
  model.mode = 'cloud'; model.uid = uid;
  model.profile = data.profile; model.years = data.years || {};
  if (migrate) { touchProfile(); Object.keys(model.years).forEach(touch); }
  setSync(model.profile ? 'saved' : 'idle'); changed();
}
export function createProfile(qazaStart, trackStart, o) {
  model.profile = defaultProfile(qazaStart, trackStart, o);
  touchProfile(); changed();
}
export function saveProfile() { touchProfile(); changed(); }
export async function resetAll() {
  if (model.mode === 'cloud') await cloud.wipe(model.uid); else localStorage.removeItem(LSK);
  model.profile = null; model.years = {}; model.undo = []; changed();
}
export function exportJSON() { return JSON.stringify({ app: 'namaz-tracker', v: 1, profile: model.profile, years: model.years }); }
export function importJSON(txt) {
  const o = JSON.parse(txt);
  if (!o?.profile?.qazaStart || !o.years) throw new Error('Ye file sahi backup nahi lagti');
  model.profile = o.profile; model.years = o.years; model.undo = [];
  touchProfile(); Object.keys(model.years).forEach(touch); changed();
}

/* ---------- cells ---------- */
function yr(y, create) { return model.years[y] || (create ? (model.years[y] = { d: {}, qa: {}, x: {} }) : null); }
const defStr = iso => (dn(iso) < dn(model.profile.trackStart) ? 'qqqqqq' : '------');
export function inRange(iso) { return dn(iso) >= dn(model.profile.qazaStart) && dn(iso) <= dn(todayISO()); }
export function getCell(iso, i) {
  const p = model.profile, n = dn(iso);
  if (n < dn(p.qazaStart)) return null;
  const e = yr(+iso.slice(0, 4))?.d?.[iso.slice(5)];
  if (e) return e[i] || '-';
  return n < dn(p.trackStart) ? 'q' : '-';
}
export const isPast = iso => dn(iso) < dn(model.profile.trackStart);
function writeCell(iso, i, v) {
  const y = +iso.slice(0, 4), k = iso.slice(5), r = yr(y, true);
  const cur = (r.d[k] || defStr(iso)).split(''); cur[i] = v;
  const s = cur.join('');
  if (s === defStr(iso)) delete r.d[k]; else r.d[k] = s;
  touch(y);
}
export function setCell(iso, i, v) { writeCell(iso, i, v); changed(); }
export function cycleCell(iso, i) {
  const s = getCell(iso, i);
  const next = isPast(iso) ? { q: 'm', m: 'p', p: 'q', '-': 'q' } : { '-': 'p', p: 'q', q: 'm', m: '-' };
  setCell(iso, i, next[s]);
}
export function enabled() { return PRAYERS.map((_, i) => i).filter(i => i < 5 || model.profile.witr); }

/* ---------- travel ---------- */
export function travelSet() {
  if (memo.ts) return memo.ts;
  const s = new Set();
  for (const r of model.profile.travel || []) { const a = dn(r.from), b = Math.min(dn(r.to), a + 20000); for (let n = a; n <= b; n++) s.add(n); }
  return (memo.ts = s);
}
export const isTravel = iso => travelSet().has(dn(iso));
export const qasrFor = (iso, i) => PRAYERS[i].qasr && isTravel(iso);
export function setTravel(from, to, on) {
  const s = new Set(travelSet());
  for (let n = dn(from); n <= dn(to); n++) on ? s.add(n) : s.delete(n);
  const arr = [...s].sort((a, b) => a - b), out = [];
  for (const n of arr) { const l = out[out.length - 1]; if (l && dn(l.to) + 1 === n) l.to = fromDn(n); else out.push({ from: fromDn(n), to: fromDn(n) }); }
  model.profile.travel = out; touchProfile(); changed();
}

/* ---------- qaza made-up log ---------- */
export function qaOn(iso) { return yr(+iso.slice(0, 4))?.qa?.[iso.slice(5)] || [0, 0, 0, 0, 0, 0]; }
function addQa(iso, i, k) {
  const r = yr(+iso.slice(0, 4), true), key = iso.slice(5), a = (r.qa[key] || [0, 0, 0, 0, 0, 0]).slice();
  a[i] = Math.max(0, a[i] + k);
  if (a.every(v => !v)) delete r.qa[key]; else r.qa[key] = a;
  touch(+iso.slice(0, 4));
}
export function makeUp(i, qasr) {
  const today = todayISO(), a = dn(model.profile.qazaStart), b = dn(today);
  for (let n = a; n <= b; n++) {
    const iso = fromDn(n);
    if (getCell(iso, i) === 'q' && qasrFor(iso, i) === qasr) {
      writeCell(iso, i, 'm'); addQa(today, i, 1);
      model.undo.push({ iso, i, today }); if (model.undo.length > 60) model.undo.shift();
      changed(); return iso;
    }
  }
  return null;
}
export function undoLast() {
  const u = model.undo.pop(); if (!u) return false;
  writeCell(u.iso, u.i, 'q'); addQa(u.today, u.i, -1); changed(); return true;
}

/* ---------- range tool ---------- */
export function setRange(from, to, v) {
  const a = Math.max(dn(from), dn(model.profile.qazaStart)), b = Math.min(dn(to), dn(todayISO()));
  const idx = enabled().filter(i => i < 5 || model.profile.witr);
  for (let n = a; n <= b; n++) { const iso = fromDn(n); idx.forEach(i => writeCell(iso, i, v === 'reset' ? (isPast(iso) ? 'q' : '-') : v)); }
  changed(); return Math.max(0, b - a + 1);
}

/* ---------- deeds ---------- */
export const deedsOn = iso => yr(+iso.slice(0, 4))?.x?.[iso.slice(5)] || [];
export function setDeed(iso, id, on) {
  const r = yr(+iso.slice(0, 4), true), k = iso.slice(5), s = new Set(r.x[k] || []);
  on ? s.add(id) : s.delete(id);
  if (s.size) r.x[k] = [...s]; else delete r.x[k];
  touch(+iso.slice(0, 4)); changed();
}
export function deedScore(iso) {
  const d = model.profile.deeds, all = [...d.do, ...d.dont].map(x => x.id), on = new Set(deedsOn(iso));
  return { done: all.filter(id => on.has(id)).length, total: all.length };
}

export function deedList(iso) {
  const d = model.profile.deeds, on = new Set(deedsOn(iso)), f = a => a.map(x => ({ label: deedLabel(x), on: on.has(x.id) }));
  return { do: f(d.do), dont: f(d.dont) };
}
/* ---------- stats ---------- */
export function stats() {
  if (memo.stats) return memo.stats;
  const p = model.profile, a = dn(p.qazaStart), b = dn(todayISO()), t = dn(p.trackStart), ts = travelSet();
  const per = PRAYERS.map(() => ({ owed: 0, owedQasr: 0, made: 0, prayed: 0 }));
  for (let n = a; n <= b; n++) {
    const iso = fromDn(n), e = yr(+iso.slice(0, 4))?.d?.[iso.slice(5)], def = n < t ? 'q' : '-', tr = ts.has(n);
    for (let i = 0; i < (p.witr ? 6 : 5); i++) {
      const s = e ? e[i] : def;
      if (s === 'q') (PRAYERS[i].qasr && tr ? per[i].owedQasr++ : per[i].owed++);
      else if (s === 'm') per[i].made++; else if (s === 'p') per[i].prayed++;
    }
  }
  let owed = 0, rak = 0, made = 0, prayed = 0;
  per.forEach((x, i) => { owed += x.owed + x.owedQasr; rak += x.owed * PRAYERS[i].rak + x.owedQasr * 2; made += x.made; prayed += x.prayed; });
  let m14 = 0; const today = todayISO();
  for (let k = 0; k < 14; k++) m14 += qaOn(addDays(today, -k)).reduce((s, v) => s + v, 0);
  return (memo.stats = { per, owed, rak, made, prayed, rate14: m14 / 14, m14 });
}
export function eta() {
  const s = stats(); if (!s.owed) return null;
  const rate = s.rate14 > 0 ? s.rate14 : model.profile.dailyTarget;
  const days = Math.ceil(s.owed / Math.max(rate, 0.01));
  return { days, rate, fromActual: s.rate14 > 0, date: addDays(todayISO(), days) };
}
export function monthStats(y, m) {
  const p = model.profile, a = Math.max(dn(p.qazaStart), dn(`${y}-${String(m).padStart(2, '0')}-01`)), b = Math.min(dn(todayISO()), dn(`${y}-${String(m).padStart(2, '0')}-${daysInMonth(y, m)}`));
  const r = { p: 0, m: 0, q: 0, u: 0, total: 0 };
  for (let n = a; n <= b; n++) { const iso = fromDn(n); for (const i of enabled()) { const s = getCell(iso, i); r.total++; if (s === 'p') r.p++; else if (s === 'm') r.m++; else if (s === 'q') r.q++; else r.u++; } }
  return r;
}
const farzAll = iso => [0, 1, 2, 3, 4].every(i => getCell(iso, i) === 'p');
export function streakAsOf(iso) {
  const t = dn(model.profile.trackStart); let n = dn(iso), c = 0;
  while (n >= t && farzAll(fromDn(n))) { c++; n--; }
  return c;
}
export function currentStreak() { const t = todayISO(); return farzAll(t) ? streakAsOf(t) : streakAsOf(addDays(t, -1)); }
export function qazaStreak() {
  const T = model.profile.dailyTarget; let c = 0, d = todayISO();
  const tot = iso => qaOn(iso).reduce((s, v) => s + v, 0);
  if (tot(d) < T) d = addDays(d, -1);
  while (dn(d) >= dn(model.profile.qazaStart) && tot(d) >= T && c < 5000) { c++; d = addDays(d, -1); }
  return c;
}
export function dayData(iso) {
  const p = model.profile, wd = weekday(iso);
  return {
    iso, dn: dn(iso), wd, statuses: [0, 1, 2, 3, 4, 5].map(i => getCell(iso, i) || '-'), witr: p.witr,
    madeUp: qaOn(iso).reduce((s, v) => s + v, 0), owed: stats().owed, streak: streakAsOf(iso),
    deeds: deedScore(iso), deedList: deedList(iso), hijri: hijriStr(iso, p.hijriOffset || 0, dn), travel: isTravel(iso),
  };
}
