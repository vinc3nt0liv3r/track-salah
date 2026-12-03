export const PRAYERS = [
  { id: 'fajr', ur: 'Fajr', rak: 2, qasr: false },
  { id: 'zuhr', ur: 'Zuhr', rak: 4, qasr: true },
  { id: 'asr', ur: 'Asr', rak: 4, qasr: true },
  { id: 'maghrib', ur: 'Maghrib', rak: 3, qasr: false },
  { id: 'isha', ur: 'Isha', rak: 4, qasr: true },
  { id: 'witr', ur: 'Witr', rak: 3, qasr: false },
];
export const MONTHS = ['Janwari', 'Farwari', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Itwar', 'Peer', 'Mangal', 'Budh', 'Jumerat', 'Jumma', 'Hafta'];
export const pad = n => String(n).padStart(2, '0');
export const isoOf = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export const dn = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export const fromDn = n => { const t = new Date(n * 864e5); return isoOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
export const todayISO = () => { const t = new Date(); return isoOf(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
export const addDays = (iso, k) => fromDn(dn(iso) + k);
export const weekday = iso => new Date(dn(iso) * 864e5).getUTCDay();
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const fmtLong = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS_EN[m - 1]} ${y}`; };
export function hijri(iso, off = 0) {
  const d = new Date(dn(iso) * 864e5 + off * 864e5);
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(d).map(x => [x.type, x.value]));
    return `${p.day} ${p.month} ${p.year} AH`;
  } catch { return ''; }
}
export const fmt = n => Number(n).toLocaleString('en-US');
export function span(days) {
  const y = Math.floor(days / 365), r = days - y * 365, m = Math.floor(r / 30), d = r - m * 30;
  const out = [];
  if (y) out.push(`${y} saal`);
  if (m) out.push(`${m} mahine`);
  if (d || !out.length) out.push(`${d} din`);
  return out.join(' ');
}
