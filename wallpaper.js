import { PRAYERS, WEEKDAYS, fmtLong, fmt } from './logic.js';

export const THEMES = [
  { id: 'ocean', name: 'Samundar', c: ['#0d2640', '#1d5c78', '#44aaa5'], accent: '#ffd98e' },
  { id: 'lavender', name: 'Lavender', c: ['#251f4d', '#58488a', '#b7a2e0'], accent: '#ffe6a8' },
  { id: 'sage', name: 'Sabz', c: ['#10291c', '#2c664a', '#8fcaa4'], accent: '#fff0b5' },
  { id: 'dusk', name: 'Shaam', c: ['#2a1a3d', '#9c4469', '#f2a47c'], accent: '#fff0c8' },
  { id: 'rose', name: 'Gulaab', c: ['#35152a', '#86395a', '#e6a3b8'], accent: '#ffeadb' },
  { id: 'midnight', name: 'Raat', c: ['#050810', '#0f1a34', '#2a4470'], accent: '#a3d3ff' },
  { id: 'sand', name: 'Ret', c: ['#f7ecda', '#ead3ab', '#d1a972'], accent: '#7a4812', light: true },
  { id: 'mint', name: 'Pudina', c: ['#ecf8f2', '#c1e7d6', '#7fc5a8'], accent: '#1b5a45', light: true },
];
export const SIZES = [
  { id: 'phone', label: 'Phone 1080×1920', w: 1080, h: 1920 },
  { id: 'iphone', label: 'iPhone 1179×2556', w: 1179, h: 2556 },
  { id: 'android', label: 'Android lamba 1440×3120', w: 1440, h: 3120 },
  { id: 'tablet', label: 'Tablet 2048×2732', w: 2048, h: 2732 },
  { id: 'hd', label: 'Desktop HD 1920×1080', w: 1920, h: 1080 },
  { id: 'qhd', label: 'Desktop QHD 2560×1440', w: 2560, h: 1440 },
  { id: 'screen', label: 'Meri screen (auto)' },
  { id: 'custom', label: 'Apna size' },
];
export function sizeOf(wp) {
  const clamp = v => Math.max(480, Math.min(6000, Math.round(+v) || 1080));
  if (wp.size === 'screen') { const r = window.devicePixelRatio || 1; return { w: clamp(screen.width * r), h: clamp(screen.height * r) }; }
  if (wp.size === 'custom') return { w: clamp(wp.w), h: clamp(wp.h) };
  const s = SIZES.find(x => x.id === wp.size) || SIZES[0];
  return { w: s.w, h: s.h };
}

const QUOTES = {
  great: [
    ['Sunlo! Allah ke zikr se hi dilon ko itminan milta hai.', 'Surah Ar-Ra’d 13:28'],
    ['Allah ko sab se pasand amal wo hai jo hamesha kiya jaye, chahe thora ho.', 'Hadith (Bukhari, Muslim)'],
    ['Agar tum shukr karoge to main tumhein aur zyada dunga.', 'Surah Ibrahim 14:7'],
  ],
  good: [
    ['Beshak namaz mominon par muqarrar waqton me farz hai.', 'Surah An-Nisa 4:103'],
    ['Sabr aur namaz se madad mango.', 'Surah Al-Baqarah 2:153'],
    ['Beshak har mushkil ke saath aasani hai.', 'Surah Ash-Sharh 94:6'],
  ],
  low: [
    ['Allah ki rehmat se mayoos na ho.', 'Surah Az-Zumar 39:53'],
    ['Gunah se tauba karne wala aisa hai jaise us ne gunah kiya hi nahi.', 'Hadith (Ibn Majah)'],
    ['Kal guzar gaya, aaj naya mauqa hai. Ek namaz se phir shuru karo.', 'Yaad dahani'],
  ],
};
export function pickMessage(d) {
  const p5 = d.statuses.slice(0, 5).filter(s => s === 'p').length;
  const tier = p5 === 5 ? 'great' : p5 >= 3 || d.madeUp > 0 ? 'good' : 'low';
  const pool = QUOTES[tier], q = pool[d.dn % pool.length];
  let head;
  if (p5 === 5 && d.madeUp > 0) head = `Paanchon namazen aur ${d.madeUp} qaza. Mashallah!`;
  else if (p5 === 5) head = 'Paanchon namazen ada. Alhamdulillah!';
  else if (d.madeUp > 0) head = `${d.madeUp} qaza ada ki. Chalte rahein!`;
  else if (p5 >= 3) head = `${p5} namazen ada. Kal aur behtar!`;
  else head = 'Naya din, nayi shuruaat.';
  return { head, quote: q[0], ref: q[1] };
}

/* ---------- helpers ---------- */
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = h => { const [r, g, b] = hex(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function resolveTheme(wp, day) {
  if (wp.theme === 'custom') {
    const c = [wp.c1, mix(wp.c1, wp.c2, 0.5), wp.c2], light = (lum(c[0]) + lum(c[2])) / 2 > 0.6;
    return { c, light, accent: light ? '#1d3b44' : mix('#ffffff', wp.c2, 0.15) };
  }
  if (wp.theme === 'auto') return THEMES[((day + (wp.seed || 0)) % THEMES.length + THEMES.length) % THEMES.length];
  return THEMES.find(t => t.id === wp.theme) || THEMES[0];
}

/* ---------- drawing ---------- */
export function drawWallpaper(cv, W, H, d, wp) {
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), th = resolveTheme(wp, d.dn), light = !!th.light, rand = rng(d.dn * 2654435761);
  const ink = light ? '#13262c' : '#ffffff', soft = light ? 'rgba(19,38,44,.70)' : 'rgba(255,255,255,.74)';
  const SERIF = `'Lora', Georgia, 'Times New Roman', serif`, SANS = `'Nunito', 'Segoe UI', system-ui, -apple-system, sans-serif`;
  const R = Math.hypot(W, H) / 2, a = (68 + (d.dn * 13) % 50) * Math.PI / 180;
  const g = x.createLinearGradient(W / 2 - Math.cos(a) * R, H / 2 - Math.sin(a) * R, W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R);
  g.addColorStop(0, th.c[0]); g.addColorStop(0.55, th.c[1]); g.addColorStop(1, th.c[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const M = Math.max(W, H);
  for (let i = 0; i < 4; i++) {
    const px = rand() * W, py = rand() * H, r = M * (0.22 + rand() * 0.28), col = i % 2 ? th.accent : th.c[2];
    const og = x.createRadialGradient(px, py, 0, px, py, r);
    og.addColorStop(0, rgba(col, 0.20 + rand() * 0.12)); og.addColorStop(1, rgba(col, 0));
    x.fillStyle = og; x.fillRect(0, 0, W, H);
  }
  const bgStyle = wp.bg || (wp.pattern === false ? 'plain' : 'calli');
  if (bgStyle === 'calli') calligraphy(x, W, H, d, th, light, rand);
  if (bgStyle === 'naqsh') {
    const s = Math.min(W, H) / 6.5; x.strokeStyle = rgba(light ? '#13262c' : '#ffffff', 0.055); x.lineWidth = Math.max(1.5, s / 70);
    const star = (cx, cy, r) => { x.beginPath(); for (let k = 0; k < 16; k++) { const ang = Math.PI * 2 * k / 16 - Math.PI / 2, rr = k % 2 ? r * 0.62 : r; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); } x.closePath(); x.stroke(); };
    for (let yy = -s / 2; yy < H + s; yy += s) for (let xx = -s / 2; xx < W + s; xx += s) { star(xx, yy, s * 0.47); star(xx + s / 2, yy + s / 2, s * 0.2); }
  }
  if (!light) { const v = x.createLinearGradient(0, H * 0.45, 0, H); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.30)'); x.fillStyle = v; x.fillRect(0, 0, W, H); }

  const land = W > H * 1.1;
  const msg = pickMessage(d), rel = relLabel(d.iso);
  const T = (s, cx, y, size, weight, color, align = 'center', fam = SANS, italic = false, ls = 0) => {
    x.font = `${italic ? 'italic ' : ''}${weight} ${size * u}px ${fam}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic';
    try { x.letterSpacing = `${ls * u}px`; } catch { }
    x.fillText(s, cx, y);
    try { x.letterSpacing = '0px'; } catch { }
  };
  const showDeeds = wp.deeds && d.deedList && (d.deedList.do.length + d.deedList.dont.length) > 0;
  const rows = showDeeds ? Math.min(8, Math.max(d.deedList.do.length, d.deedList.dont.length)) : 0;
  const H_DATE = 300, H_CIR = 170, H_STAT = 120, H_DEED = showDeeds ? 46 + rows * 40 : 0, H_Q = 270, G = 34;
  const colsH = H_CIR + G + H_STAT + (showDeeds ? G + H_DEED : 0);
  var u = land ? Math.min(H / 1080, W / 1920) : Math.min(W / 1080, (H * 0.74) / (H_DATE + G + colsH + G + H_Q));

  const dateBlock = (cx, y) => {
    T(`${rel} KI PROGRESS`, cx, y + 30 * u, 28, 800, rgba(th.accent, 0.95), 'center', SANS, false, 7);
    T(WEEKDAYS[d.wd], cx, y + 138 * u, 116, 700, ink, 'center', SERIF);
    T(fmtLong(d.iso), cx, y + 196 * u, 44, 600, ink);
    let yy = y + 196 * u;
    if (wp.hijri && d.hijri) { yy += 48 * u; T(d.hijri, cx, yy, 32, 600, soft); }
    if (d.wd === 5) { yy += 54 * u; T('Jumma Mubarak', cx, yy, 36, 800, rgba(th.accent, 1), 'center', SERIF, true); }
  };

  const circles = (cx, y, w) => {
    const n = d.witr ? 6 : 5, step = Math.min(w / n, 190 * u), r = Math.min(60 * u, step * 0.36), x0 = cx - step * (n - 1) / 2, cy = y + r;
    for (let i = 0; i < n; i++) {
      const s = d.statuses[i], px = x0 + step * i;
      x.lineWidth = Math.max(3, 5 * u);
      if (s === 'p' || s === 'm') {
        x.fillStyle = s === 'p' ? th.accent : (light ? '#2a77b8' : '#8ccbff');
        x.beginPath(); x.arc(px, cy, r, 0, 7); x.fill();
        x.strokeStyle = light ? '#ffffff' : '#10222c'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = Math.max(4, r * 0.16);
        x.beginPath(); x.moveTo(px - r * 0.34, cy + r * 0.02); x.lineTo(px - r * 0.08, cy + r * 0.3); x.lineTo(px + r * 0.38, cy - r * 0.24); x.stroke();
      } else if (s === 'q') {
        x.strokeStyle = light ? '#c0432e' : '#ff9b8b'; x.fillStyle = rgba(light ? '#c0432e' : '#ff9b8b', 0.12);
        x.beginPath(); x.arc(px, cy, r, 0, 7); x.fill(); x.stroke(); x.lineCap = 'round';
        x.beginPath(); x.moveTo(px - r * 0.28, cy - r * 0.28); x.lineTo(px + r * 0.28, cy + r * 0.28); x.moveTo(px + r * 0.28, cy - r * 0.28); x.lineTo(px - r * 0.28, cy + r * 0.28); x.stroke();
      } else {
        x.strokeStyle = rgba(light ? '#13262c' : '#ffffff', 0.32); x.setLineDash([10 * u, 10 * u]);
        x.beginPath(); x.arc(px, cy, r, 0, 7); x.stroke(); x.setLineDash([]);
      }
      T(i === 1 && d.wd === 5 ? 'Jumma' : PRAYERS[i].ur, px, cy + r + 42 * u, 27, 700, soft);
    }
  };

  const stats = (cx, y, w) => {
    const items = [[fmt(d.madeUp), 'Qaza ada'], [fmt(d.owed), 'Baqi qaza'], [fmt(d.streak), 'Din streak']];
    const cw = w / items.length;
    items.forEach((it, i) => {
      const px = cx - w / 2 + cw * (i + 0.5);
      let fs = 70; x.font = `800 ${fs * u}px ${SERIF}`; while (x.measureText(it[0]).width > cw * 0.9 && fs > 34) { fs -= 4; x.font = `800 ${fs * u}px ${SERIF}`; }
      T(it[0], px, y + 64 * u, fs, 800, ink, 'center', SERIF);
      T(it[1], px, y + 106 * u, 26, 700, soft);
      if (i) { x.strokeStyle = rgba(light ? '#13262c' : '#ffffff', 0.18); x.lineWidth = 2 * u; x.beginPath(); x.moveTo(cx - w / 2 + cw * i, y + 14 * u); x.lineTo(cx - w / 2 + cw * i, y + 100 * u); x.stroke(); }
    });
  };

  const fitText = (s, maxW, size, weight) => {
    x.font = `${weight} ${size * u}px ${SANS}`;
    if (x.measureText(s).width <= maxW) return s;
    while (s.length > 3 && x.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s.trimEnd() + '…';
  };
  const deeds = (cx, y, w) => {
    const gap = 36 * u, cw = (w - gap) / 2, L = d.deedList;
    [['Kiye gaye kaam', L.do, cx - w / 2], ['Se bache', L.dont, cx - w / 2 + cw + gap]].forEach(([title, list, left]) => {
      const done = list.filter(i => i.on).length;
      T(`${title}  ${done}/${list.length}`, left, y + 28 * u, 27, 800, rgba(th.accent, 1), 'left', SANS, false, 1);
      x.strokeStyle = rgba(light ? '#13262c' : '#ffffff', 0.18); x.lineWidth = 2 * u; x.beginPath(); x.moveTo(left, y + 42 * u); x.lineTo(left + cw, y + 42 * u); x.stroke();
      list.slice(0, rows).forEach((it, k) => {
        const ry = y + (46 + 20 + k * 40) * u, rr_ = 11 * u, px = left + rr_;
        if (it.on) {
          x.fillStyle = th.accent; x.beginPath(); x.arc(px, ry - 9 * u, rr_, 0, 7); x.fill();
          x.strokeStyle = light ? '#fff' : '#10222c'; x.lineWidth = Math.max(2.5, 3 * u); x.lineCap = 'round'; x.lineJoin = 'round';
          x.beginPath(); x.moveTo(px - 5 * u, ry - 9 * u); x.lineTo(px - 1 * u, ry - 4.5 * u); x.lineTo(px + 6 * u, ry - 14 * u); x.stroke();
        } else {
          x.strokeStyle = rgba(light ? '#13262c' : '#ffffff', 0.35); x.lineWidth = Math.max(2, 2.5 * u);
          x.beginPath(); x.arc(px, ry - 9 * u, rr_, 0, 7); x.stroke();
        }
        T(fitText(it.label, cw - 38 * u, 25, it.on ? 700 : 600), left + 34 * u, ry, 25, it.on ? 700 : 600, it.on ? ink : soft, 'left');
      });
      if (list.length > rows) T(`+${list.length - rows} aur`, left, y + (46 + 20 + rows * 40) * u - 4 * u, 20, 600, soft, 'left');
    });
  };

  const quoteAt = (cx, y, w) => {
    const h = H_Q * u, left = cx - w / 2;
    x.fillStyle = rgba('#ffffff', light ? 0.45 : 0.10); rr(x, left, y, w, h, 34 * u); x.fill();
    x.strokeStyle = rgba(light ? '#13262c' : '#ffffff', 0.12); x.lineWidth = 2 * u; x.stroke();
    T(msg.head, cx, y + 64 * u, 36, 800, rgba(th.accent, 1), 'center', SANS);
    if (!wp.quote) return;
    let fs = 35, lines;
    for (; fs >= 22; fs -= 2) { x.font = `italic 600 ${fs * u}px ${SERIF}`; lines = wrap(x, `“${msg.quote}”`, w - 90 * u); if (lines.length <= 3 && (112 + lines.length * fs * 1.38) <= 232) break; }
    lines.forEach((ln, i) => T(ln, cx, y + (118 + i * fs * 1.38) * u, fs, 600, ink, 'center', SERIF, true));
    T(`— ${msg.ref}`, cx, y + 248 * u, 24, 700, soft);
  };

  const column = (cx, y, w) => {
    circles(cx, y, w); y += (H_CIR + G) * u;
    stats(cx, y, w); y += (H_STAT + G) * u;
    if (showDeeds) deeds(cx, y, w);
  };
  if (!land) {
    const w = Math.min(W * 0.86, 940 * u), cx = W / 2;
    const total = H_DATE + G + colsH + G + H_Q;
    let y = H * 0.96 - total * u; y = Math.max(y, H * 0.22);
    dateBlock(cx, y); y += (H_DATE + G) * u;
    column(cx, y, w); y += (colsH + G) * u;
    quoteAt(cx, y, w);
  } else {
    const cl = W * 0.26, cr = W * 0.7, wl = W * 0.40, wr = W * 0.46;
    let y = H / 2 - (H_DATE + G + H_Q) * u / 2;
    dateBlock(cl, y); quoteAt(cl, y + (H_DATE + G) * u, wl);
    column(cr, H / 2 - colsH * u / 2, wr);
  }
}
function calligraphy(x, W, H, d, th, light, rand) {
  const PH = ['الله', 'سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'ما شاء الله', 'أستغفر الله', 'بسم الله'];
  const ink = light ? '19,38,44' : '255,255,255', S = Math.min(W, H), FAM = ['Aref Ruqaa', 'Amiri'];
  x.save(); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  // tiled dhikr, staggered rows, gentle rotation
  const step = S / 4.2; let row = 0;
  for (let yy = -step * 0.3; yy < H + step; yy += step * 0.78, row++) {
    for (let xx = -step * 0.5 + (row % 2) * step * 0.55; xx < W + step; xx += step * 1.15) {
      const ph = PH[Math.floor(rand() * PH.length)], fs = step * (0.26 + rand() * 0.16);
      x.save(); x.translate(xx + (rand() - 0.5) * step * 0.2, yy + (rand() - 0.5) * step * 0.1); x.rotate((rand() - 0.5) * 0.5);
      x.font = `700 ${fs}px '${FAM[rand() < 0.6 ? 0 : 1]}', serif`; x.fillStyle = `rgba(${ink},${0.032 + rand() * 0.03})`; x.fillText(ph, 0, 0); x.restore();
    }
  }
  // large ghost calligraphy
  const land = W > H * 1.1, gx = land ? W * 0.5 : W / 2, gy = land ? H * 0.5 : H * 0.23, gs = land ? H * 0.62 : W * 0.36;
  x.font = `700 ${gs}px 'Aref Ruqaa', 'Amiri', serif`; x.fillStyle = `rgba(${light ? '19,38,44' : '255,255,255'},${land ? 0.05 : 0.10})`; x.fillText('الله', gx, gy);
  x.restore();
}
export async function ensureFonts() {
  if (!document.fonts?.load) return;
  const t = 'الله أكبر سبحان لا إله ما شاء أستغفر بسم الحمد لله';
  try { await Promise.all([document.fonts.load("700 80px 'Aref Ruqaa'", t), document.fonts.load("700 80px 'Amiri'", t), document.fonts.load("700 40px 'Lora'"), document.fonts.load("700 40px 'Nunito'")]); } catch { }
}
function rr(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
function wrap(x, text, maxW) {
  const words = text.split(' '), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
function relLabel(iso) {
  const t = new Date(), a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5, [y, m, d] = iso.split('-').map(Number), b = Date.UTC(y, m - 1, d) / 864e5;
  return a - b === 0 ? 'AAJ' : a - b === 1 ? 'KAL' : 'IS DIN';
}
